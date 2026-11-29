import { afterAll, describe, expect, it } from 'bun:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import {
  archiveTokenOrThrow,
  ignoreNotFound,
  infraProviderDescriptor,
  isArchiveHostingProvider,
  isImplementedInfraProvider,
  isInfraProvider,
  makeUnixSocketSend,
} from '../src/index.ts';

const unixSocketPath = join(tmpdir(), `inixiative-infra-core-${process.pid}.sock`);
const unixServer = Bun.serve({
  unix: unixSocketPath,
  fetch: async (request) => {
    const path = new URL(request.url).pathname;
    if (path === '/ok') return Response.json({ transport: 'node-http-unix' });
    if (path === '/echo')
      return Response.json({
        method: request.method,
        auth: request.headers.get('authorization'),
        query: new URL(request.url).search,
        body: await request.json(),
      });
    if (path === '/empty') return new Response(null, { status: 204 });
    if (path === '/redirect') return Response.redirect('http://localhost/ok', 302);
    if (path === '/slow-stream') {
      return new Response(
        new ReadableStream({
          async start(controller) {
            controller.enqueue(new TextEncoder().encode('{"partial":'));
            await Bun.sleep(250);
            controller.enqueue(new TextEncoder().encode('true}'));
            controller.close();
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response('missing', { status: 404 });
  },
});

afterAll(() => unixServer.stop(true));

const client = { baseUrl: 'http://localhost/', send: makeUnixSocketSend(unixSocketPath) };
const input = { parse: (value: unknown) => value as { path: string } };
const readPath = makeApiOperation({
  key: 'paths.read',
  idempotent: true,
  response: 'json',
  input,
  toRequest: ({ path }) => ({ path }),
  parse: ({ body }) => body,
});
const sendNothing = makeApiOperation({
  key: 'paths.empty',
  idempotent: true,
  response: 'empty',
  input,
  toRequest: ({ path }) => ({ path }),
  parse: ({ status }) => status,
});
const echo = makeApiOperation({
  key: 'paths.echo',
  idempotent: false,
  response: 'json',
  input,
  toRequest: () => ({
    path: 'echo',
    method: 'PUT',
    headers: { Authorization: 'Bearer socket-token' },
    query: { a: 1 },
    body: { hello: 'world' },
  }),
  parse: ({ body }) => body,
});

describe('makeUnixSocketSend', () => {
  it('carries an operation over a Unix domain socket: method, headers, query, body and an empty answer', async () => {
    expect(await readPath(client, { path: 'ok' })).toEqual({ transport: 'node-http-unix' });
    expect(await echo(client, { path: 'echo' })).toEqual({
      method: 'PUT',
      auth: 'Bearer socket-token',
      query: '?a=1',
      body: { hello: 'world' },
    });
    expect(await sendNothing(client, { path: 'empty' })).toBe(204);
  });

  it('fails the way fetch does: a failed status, a refused redirect, and the request deadline', async () => {
    await expect(readPath(client, { path: 'missing' })).rejects.toMatchObject({
      code: 'provider_not_found',
    });
    await expect(readPath(client, { path: 'redirect' })).rejects.toMatchObject({
      code: 'provider_unreachable',
    });
    await expect(
      readPath(client, { path: 'slow-stream' }, { timeoutMs: 40 }),
    ).rejects.toMatchObject({ code: 'provider_unreachable' });
    const shortDeadline = {
      ...client,
      send: makeUnixSocketSend(unixSocketPath, { timeoutMs: 40 }),
    };
    await expect(
      readPath(shortDeadline, { path: 'slow-stream' }, { timeoutMs: 60_000 }),
    ).rejects.toMatchObject({ code: 'provider_unreachable' });
    const nowhere = { ...client, send: makeUnixSocketSend(`${unixSocketPath}.absent`) };
    await expect(readPath(nowhere, { path: 'ok' })).rejects.toMatchObject({
      code: 'provider_unreachable',
    });
  });
});

describe('core', () => {
  it('ignores only a provider_not_found ApiError', () => {
    expect(() => ignoreNotFound(new ApiError('provider_not_found'))).not.toThrow();
    const denied = new ApiError('provider_access_denied');
    expect(() => ignoreNotFound(denied)).toThrow(denied);
    const plain = new Error('provider_not_found');
    expect(() => ignoreNotFound(plain)).toThrow(plain);
  });

  it('refuses an archive deployment without its server token', () => {
    const deployment = { workspaceId: 'w', name: 'n', imageVersion: '1', ids: {} };
    expect(() => archiveTokenOrThrow(deployment)).toThrow(ApiError);
    expect(archiveTokenOrThrow({ ...deployment, archiveToken: 'token' })).toBe('token');
  });

  it('exposes accurate provider capability guards and descriptors', () => {
    expect(isInfraProvider('fly')).toBe(true);
    expect(isInfraProvider('aws')).toBe(true);
    expect(isInfraProvider('unknown')).toBe(false);

    expect(isImplementedInfraProvider('firecracker')).toBe(true);
    expect(isImplementedInfraProvider('gcp')).toBe(false);

    expect(isArchiveHostingProvider('railway')).toBe(true);
    expect(isArchiveHostingProvider('render')).toBe(true);
    expect(isArchiveHostingProvider('fly')).toBe(false);

    expect(infraProviderDescriptor('fly')).toMatchObject({
      isolation: 'microvm',
      supportsSuspend: true,
      suspendMaxMemoryMb: 2048,
      supportsByoAccount: true,
      supportsManagedAccount: true,
    });
    expect(infraProviderDescriptor('aws')).toMatchObject({
      implemented: false,
      isolation: 'microvm',
      supportsSuspend: true,
    });
  });
});
