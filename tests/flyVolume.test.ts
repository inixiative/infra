import { describe, expect, it } from 'bun:test';
import { ensureFlyVolume, makeBearerClient } from '../src/index.ts';

const input = { appName: 'customer', region: 'iad', name: 'data', sizeGb: 2 };
const volume = {
  id: 'vol_123',
  region: 'iad',
  name: 'data',
  state: 'created',
  encrypted: true,
  size_gb: 2,
};
const fixture = (existing: unknown[]) => {
  const writes: unknown[] = [];
  const client = makeBearerClient({
    token: async () => 'test',
    baseUrl: 'https://fly.test/v1',
    send: async (request) => {
      expect(new URL(request.url).pathname).toBe('/v1/apps/customer/volumes');
      if (request.method === 'GET') return Response.json(existing);
      expect(request.method).toBe('POST');
      writes.push(await request.json());
      existing.push(volume);
      return Response.json(volume);
    },
  });
  return { client, writes };
};
describe('ensureFlyVolume', () => {
  it('reuses storage after an interrupted machine deployment', async () => {
    const { client, writes } = fixture([]);
    expect(await ensureFlyVolume(client, input)).toEqual(volume);
    expect(await ensureFlyVolume(client, input)).toEqual(volume);
    expect(writes).toEqual([{ name: 'data', size_gb: 2, region: 'iad', encrypted: true }]);
  });
  it('never creates replacement storage over a mismatch or an unavailable mount', async () => {
    for (const existing of [
      [volume, volume],
      [{ ...volume, encrypted: false }],
      [{ ...volume, region: 'sea' }],
      [{ ...volume, size_gb: 1 }],
      [{ ...volume, state: 'creating' }],
      [{ ...volume, attached_machine_id: 'live' }],
    ]) {
      const { client, writes } = fixture(existing);
      await expect(ensureFlyVolume(client, input)).rejects.toThrow();
      expect(writes).toHaveLength(0);
    }
  });
});
