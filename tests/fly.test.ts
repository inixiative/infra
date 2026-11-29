import { beforeEach, describe, expect, it } from 'bun:test';
import { ApiError } from '@inixiative/api-client';
import {
  FLY_SUSPEND_MAX_MEMORY_MB,
  flyInfrastructureResourceServices as fly,
  flyOperations,
  makeBearerClient,
} from '../src/index.ts';

const FAKE_TOKEN = 'fly-test-token';

type MachineRecord = {
  id: string;
  name: string;
  appName: string;
  state: string;
  region: string;
  instance_id: string;
  created_at?: string;
  updated_at: string;
  config: {
    image: string;
    env?: Record<string, string>;
    guest: { cpu_kind: string; cpus: number; memory_mb: number };
    mounts?: { volume: string; path: string }[];
    auto_destroy?: boolean;
    services?: unknown[];
    checks?: Record<string, unknown>;
    metadata?: Record<string, string>;
  };
  events: { type: string; status: string; timestamp: number }[];
};

const state = {
  machines: new Map<string, MachineRecord>(),
  requests: [] as { method: string; path: string; query: string; body?: unknown }[],
  nextErrorStatus: undefined as number | undefined,
  waitTimesOut: false,
  accepts: [] as (string | null)[],
};

let idCounter = 0;
const nextId = () => `mach${++idCounter}`;

const flyApi = async (request: Request): Promise<Response> => {
  state.accepts.push(request.headers.get('accept'));
  if (request.headers.get('authorization') !== `Bearer ${FAKE_TOKEN}`) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  if (state.nextErrorStatus) {
    const status = state.nextErrorStatus;
    state.nextErrorStatus = undefined;
    return Response.json({ error: `forced ${status}` }, { status });
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/v1/, '');
  const body =
    request.method === 'POST' || request.method === 'PUT'
      ? await request.json().catch(() => undefined)
      : undefined;
  state.requests.push({ method: request.method, path, query: url.search, body });

  const [, apps, appName, machinesSegment, machineId, action] = path.split('/');
  if (apps !== 'apps' || machinesSegment !== 'machines') {
    return Response.json({ error: 'not found' }, { status: 404 });
  }

  if (request.method === 'GET' && !machineId) {
    const machines = [...state.machines.values()].filter((m) => m.appName === appName);
    return Response.json(machines);
  }

  if (request.method === 'POST' && !machineId) {
    const input = body as {
      name: string;
      region?: string;
      config: MachineRecord['config'];
    };
    const now = Date.now();
    const record: MachineRecord = {
      id: nextId(),
      name: input.name,
      appName,
      state: 'started',
      region: input.region ?? 'iad',
      instance_id: `inst-${idCounter}`,
      created_at: new Date(now).toISOString(),
      updated_at: new Date(now).toISOString(),
      config: input.config,
      events: [{ type: 'start', status: 'started', timestamp: now - 120_000 }],
    };
    state.machines.set(record.id, record);
    return Response.json(record, { status: 200 });
  }

  const machine = machineId ? state.machines.get(machineId) : undefined;
  if (!machine || machine.appName !== appName) {
    return Response.json({ error: 'machine not found' }, { status: 404 });
  }

  if (action === 'suspend' && request.method === 'POST') {
    machine.state = 'suspended';
    machine.events.push({ type: 'suspend', status: 'suspended', timestamp: Date.now() });
    return Response.json({ ok: true });
  }
  if (action === 'start' && request.method === 'POST') {
    machine.state = 'started';
    machine.instance_id = `inst-woken-${++idCounter}`;
    machine.events.push({ type: 'start', status: 'started', timestamp: Date.now() });
    return Response.json({ ok: true });
  }
  if (action === 'wait' && request.method === 'GET') {
    if (state.waitTimesOut) return Response.json({ error: 'deadline_exceeded' }, { status: 408 });
    return Response.json({ ok: true });
  }
  if (request.method === 'GET' && !action) {
    return Response.json(machine);
  }
  if (request.method === 'DELETE' && !action) {
    state.machines.delete(machine.id);
    return Response.json({ ok: true });
  }

  return Response.json({ error: 'not found' }, { status: 404 });
};

const appName = 'inixiative-workers';
const baseUrl = 'https://fly.test/v1';
const client = makeBearerClient({ token: async () => FAKE_TOKEN, baseUrl, send: flyApi });

describe('flyInfrastructureResourceServices', () => {
  beforeEach(() => {
    state.machines.clear();
    state.requests.length = 0;
    state.nextErrorStatus = undefined;
    state.waitTimesOut = false;
    state.accepts.length = 0;
  });

  it('provisions a Firecracker Machine with checks, suspends+waits, wakes without stale instance_id, reconciles usage, and destroys', async () => {
    const handle = await fly.provisionInfrastructureResource(client, {
      appName,
      spec: {
        name: 'worker-proj-1',
        image: 'ghcr.io/example/worker:1.0.0',
        memoryMb: 2048,
        cpuKind: 'shared',
        vcpus: 2,
        region: 'iad',
        env: { WORKER_MODE: 'interactive' },
        volume: { name: 'cache', volumeId: 'vol_123', mountPath: '/var/cache/worker' },
        labels: { project: 'example' },
        port: { internalPort: 4500, publicHttps: true },
        healthcheckPath: '/health',
      },
    });

    expect(handle).toMatchObject({
      provider: 'fly',
      region: 'iad',
      appName,
      memoryMb: 2048,
      vcpus: 2,
      url: 'https://inixiative-workers.fly.dev',
    });

    const createdMachine = state.machines.get(handle.externalId);
    expect(createdMachine?.config.guest).toEqual({
      cpu_kind: 'shared',
      cpus: 2,
      memory_mb: 2048,
    });
    expect(createdMachine?.config.mounts).toEqual([
      { volume: 'vol_123', path: '/var/cache/worker' },
    ]);
    expect(createdMachine?.config.checks).toMatchObject({
      httpget: { path: '/health', port: 4500 },
    });

    await fly.suspendInfrastructureResource(client, handle);
    expect(
      state.requests.some(
        (req) =>
          req.path === `/apps/inixiative-workers/machines/${handle.externalId}/wait` &&
          req.query.includes('state=suspended') &&
          req.query.includes('timeout=30'),
      ),
    ).toBe(true);

    await fly.wakeInfrastructureResource(client, handle);
    const wakeWait = state.requests.find(
      (req) =>
        req.path === `/apps/inixiative-workers/machines/${handle.externalId}/wait` &&
        req.query.includes('state=started'),
    );
    expect(wakeWait).toBeDefined();
    expect(wakeWait?.query).not.toContain('instance_id');

    const machine = state.machines.get(handle.externalId);
    if (machine) {
      const base = Date.now() - 300_000;
      machine.state = 'started';
      machine.events = [
        { type: 'start', status: 'started', timestamp: base },
        { type: 'suspend', status: 'suspended', timestamp: base + 100_000 },
        { type: 'start', status: 'started', timestamp: base + 220_000 },
      ];
    }
    const usage = await fly.fetchInfrastructureResourceUsage(client, {
      ...handle,
      metadata: { rootfsGb: 'not-a-number' },
    });
    expect(usage.metered).toBe(true);
    expect(usage.activeSeconds).toBeGreaterThanOrEqual(170);
    expect(usage.suspendedSeconds).toBe(120);
    expect(usage.rootfsGb).toBe(0);

    if (machine) {
      const base = Date.now() - 300_000;
      machine.state = 'stopped';
      machine.events = [{ type: 'start', status: 'started', timestamp: base }];
    }
    const reconciled = await fly.fetchInfrastructureResourceUsage(client, handle);
    expect(reconciled.activeSeconds).toBe(0);
    expect(reconciled.metered).toBe(true);

    if (machine) machine.events = [];
    const emptyUsage = await fly.fetchInfrastructureResourceUsage(client, handle);
    expect(emptyUsage).toMatchObject({ activeSeconds: 0, suspendedSeconds: 0, metered: false });

    const listed = await fly.fetchInfrastructureResources(client, { appName });
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({
      provider: 'fly',
      externalId: handle.externalId,
      name: 'worker-proj-1',
      state: 'stopped',
      providerState: 'stopped',
      region: 'iad',
      memoryMb: 2048,
      vcpus: 2,
      labels: { project: 'example' },
    });
    expect(listed[0]?.createdAt).toBeDefined();

    await fly.destroyInfrastructureResource(client, handle);
    expect(state.machines.size).toBe(0);
    expect(state.requests.at(-1)).toMatchObject({ method: 'DELETE', query: '?force=true' });
    await fly.destroyInfrastructureResource(client, handle);
  });

  it('rejects missing volumeId, non-empty egressAllowlist, a handle without appName, and suspend > 2048 MB', async () => {
    const spec = { image: 'ghcr.io/example/worker:1.0.0', memoryMb: 1024, vcpus: 1 };
    await expect(
      fly.provisionInfrastructureResource(client, {
        appName,
        spec: { ...spec, name: 'egress-blocked', egressAllowlist: ['api.example.com'] },
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });

    await expect(
      fly.provisionInfrastructureResource(client, {
        appName,
        spec: { ...spec, name: 'missing-volume-id', volume: { name: 'cache', mountPath: '/c' } },
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    expect(state.requests).toHaveLength(0);

    await expect(
      fly.fetchInfrastructureResourceStatus(client, { provider: 'fly', externalId: 'x' }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    expect(state.requests).toHaveLength(0);

    const handle = await fly.provisionInfrastructureResource(client, {
      appName,
      spec: { ...spec, name: 'oversized-machine', memoryMb: FLY_SUSPEND_MAX_MEMORY_MB + 512 },
    });

    state.requests.length = 0;
    await expect(fly.suspendInfrastructureResource(client, handle)).rejects.toMatchObject({
      code: 'invalid_request',
    });
    expect(state.requests.some((req) => req.path.endsWith('/suspend'))).toBe(false);

    await expect(
      fly.suspendInfrastructureResource(client, { ...handle, memoryMb: undefined }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(state.requests.some((req) => req.path.endsWith('/suspend'))).toBe(false);
  });

  it('maps HTTP 401, 409, 429, and 503 responses to ApiError codes', async () => {
    const handle = { provider: 'fly', externalId: 'x', appName } as const;
    const badToken = makeBearerClient({ token: async () => 'bad-token', baseUrl, send: flyApi });
    await expect(fly.fetchInfrastructureResourceStatus(badToken, handle)).rejects.toMatchObject({
      code: 'provider_authentication_expired',
    });

    state.nextErrorStatus = 409;
    await expect(fly.fetchInfrastructureResourceStatus(client, handle)).rejects.toMatchObject({
      code: 'provider_failed',
      providerStatus: 409,
      detail: 'forced 409',
    });
    expect(state.accepts.every((accept) => accept === 'application/json')).toBe(true);

    state.nextErrorStatus = 429;
    await expect(fly.fetchInfrastructureResourceStatus(client, handle)).rejects.toMatchObject({
      code: 'provider_rate_limited',
    });

    state.nextErrorStatus = 503;
    await expect(fly.fetchInfrastructureResourceStatus(client, handle)).rejects.toMatchObject({
      code: 'provider_failed',
      providerStatus: 503,
    });
  });

  it('answers a wait that ran out of time as provider_temporarily_unavailable', async () => {
    const handle = await fly.provisionInfrastructureResource(client, {
      appName,
      spec: { name: 'slow', image: 'ghcr.io/example/worker:1.0.0', memoryMb: 512, vcpus: 1 },
    });
    state.waitTimesOut = true;
    await expect(fly.wakeInfrastructureResource(client, handle)).rejects.toMatchObject({
      code: 'provider_temporarily_unavailable',
      providerStatus: 408,
    });
  });

  it('keys every Fly operation by its own catalog key and sends each to its Machines path', async () => {
    expect(Object.keys(flyOperations).sort()).toEqual([
      'machines.create',
      'machines.destroy',
      'machines.list',
      'machines.read',
      'machines.start',
      'machines.suspend',
      'machines.wait',
    ]);
    expect(flyOperations['machines.create'].definition.timeoutMs).toBe(30_000);
    expect(flyOperations['machines.read'].definition).not.toHaveProperty('timeoutMs');
    for (const [key, operation] of Object.entries(flyOperations)) {
      expect(key).toBe(operation.definition.key);
    }
    await expect(
      flyOperations['machines.read'](client, { appName: '', machineId: 'x' }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    await expect(
      flyOperations['machines.read'](client, { appName, machineId: '..' }),
    ).rejects.toMatchObject({ code: 'unsupported_operation' });
    expect(state.requests).toHaveLength(0);
  });
});
