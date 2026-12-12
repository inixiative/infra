import { beforeEach, describe, expect, it } from 'bun:test';
import { ApiError } from '@inixiative/api-client';
import {
  ensureFlyApp,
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

type AppRecord = {
  id: string;
  name: string;
  orgSlug: string;
  network?: string;
  status: string;
};

const state = {
  apps: new Map<string, AppRecord>(),
  machines: new Map<string, MachineRecord>(),
  requests: [] as { method: string; path: string; query: string; body?: unknown }[],
  nextErrorStatus: undefined as number | undefined,
  raceNextAppCreate: false,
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
  if (apps !== 'apps') {
    return Response.json({ error: 'not found' }, { status: 404 });
  }

  // App-level endpoints: GET /v1/apps, POST /v1/apps, GET /v1/apps/:appName, DELETE /v1/apps/:appName
  if (!appName) {
    if (request.method === 'GET') {
      const orgSlug = url.searchParams.get('org_slug');
      const matched = [...state.apps.values()]
        .filter((app) => !orgSlug || app.orgSlug === orgSlug)
        .map((app) => ({
          id: app.id,
          name: app.name,
          network: app.network ?? 'default',
          status: app.status,
          machine_count: [...state.machines.values()].filter((m) => m.appName === app.name).length,
          volume_count: 0,
          organization: { name: app.orgSlug, slug: app.orgSlug },
        }));
      return Response.json({ total_apps: matched.length, apps: matched });
    }
    if (request.method === 'POST') {
      const input = body as {
        name: string;
        org_slug: string;
        network?: string;
        enable_subdomains?: boolean;
      };
      if (state.raceNextAppCreate) {
        state.raceNextAppCreate = false;
        state.apps.set(input.name, {
          id: `app-${++idCounter}`,
          name: input.name,
          orgSlug: input.org_slug,
          network: input.network ?? 'default',
          status: 'pending',
        });
        return Response.json({ error: 'App name already taken' }, { status: 422 });
      }
      if (state.apps.has(input.name)) {
        return Response.json({ error: 'App name already taken' }, { status: 422 });
      }
      const created: AppRecord = {
        id: `app-${++idCounter}`,
        name: input.name,
        orgSlug: input.org_slug,
        network: input.network ?? 'default',
        status: 'pending',
      };
      state.apps.set(input.name, created);
      return Response.json(
        {
          id: created.id,
          name: created.name,
          network: created.network,
          status: created.status,
          machine_count: 0,
          volume_count: 0,
          organization: { name: created.orgSlug, slug: created.orgSlug },
        },
        { status: 201 },
      );
    }
    return Response.json({ error: 'method not allowed' }, { status: 405 });
  }

  if (!machinesSegment) {
    const existingApp = state.apps.get(appName);
    if (request.method === 'GET') {
      if (!existingApp) return Response.json({ error: 'app not found' }, { status: 404 });
      return Response.json({
        id: existingApp.id,
        name: existingApp.name,
        network: existingApp.network ?? 'default',
        status: existingApp.status,
        machine_count: [...state.machines.values()].filter((m) => m.appName === existingApp.name)
          .length,
        volume_count: 0,
        organization: { name: existingApp.orgSlug, slug: existingApp.orgSlug },
      });
    }
    if (request.method === 'DELETE') {
      if (!existingApp) return Response.json({ error: 'app not found' }, { status: 404 });
      state.apps.delete(appName);
      for (const [id, m] of state.machines) {
        if (m.appName === appName) state.machines.delete(id);
      }
      return new Response(null, { status: 202 });
    }
    return Response.json({ error: 'not found' }, { status: 404 });
  }

  if (machinesSegment !== 'machines') {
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
    state.apps.clear();
    state.machines.clear();
    state.requests.length = 0;
    state.nextErrorStatus = undefined;
    state.raceNextAppCreate = false;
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

  it('creates, lists, ensures idempotently with isolated 6PN networks, rejects conflicts, recovers races, and destroys Fly apps', async () => {
    expect(await flyOperations['apps.read'](client, { appName: 'inix-c-prod-abc123' })).toBeNull();

    const ensured = await ensureFlyApp(client, {
      appName: 'inix-c-prod-abc123',
      orgSlug: 'inixiative',
      network: 'inix-p-prod-abc123',
      enableSubdomains: true,
    });
    expect(ensured).toMatchObject({
      name: 'inix-c-prod-abc123',
      network: 'inix-p-prod-abc123',
      machineCount: 0,
      organization: { slug: 'inixiative' },
    });
    const createReq = state.requests.find((r) => r.method === 'POST' && r.path === '/apps');
    expect(createReq?.query).toBe('?wait=true');
    expect(createReq?.body).toEqual({
      name: 'inix-c-prod-abc123',
      org_slug: 'inixiative',
      network: 'inix-p-prod-abc123',
      enable_subdomains: true,
    });

    // Idempotent second call hits apps.read only, never re-creates.
    state.requests.length = 0;
    const again = await ensureFlyApp(client, {
      appName: 'inix-c-prod-abc123',
      orgSlug: 'inixiative',
      network: 'inix-p-prod-abc123',
    });
    expect(again.id).toBe(ensured.id);
    expect(state.requests.map((r) => `${r.method} ${r.path}`)).toEqual([
      'GET /apps/inix-c-prod-abc123',
    ]);

    // Network mismatch fails closed with conflict.
    await expect(
      ensureFlyApp(client, {
        appName: 'inix-c-prod-abc123',
        orgSlug: 'inixiative',
        network: 'different-net',
      }),
    ).rejects.toMatchObject({ code: 'conflict', detail: 'network' });

    // Org mismatch fails closed with conflict.
    await expect(
      ensureFlyApp(client, {
        appName: 'inix-c-prod-abc123',
        orgSlug: 'other-org',
        network: 'inix-p-prod-abc123',
      }),
    ).rejects.toMatchObject({ code: 'conflict', detail: 'orgSlug' });

    // Missing organization or network in response fails closed with explicit conflict detail.
    const sparseClient = makeBearerClient({
      token: async () => FAKE_TOKEN,
      baseUrl,
      send: async () => Response.json({ id: 'app-sparse', name: 'sparse-app' }),
    });
    await expect(
      ensureFlyApp(sparseClient, {
        appName: 'sparse-app',
        orgSlug: 'inixiative',
        network: 'inix-p-prod-sparse',
      }),
    ).rejects.toMatchObject({ code: 'conflict', detail: 'orgSlug, network' });

    // Concurrent creation race (422 after read miss) recovers by re-reading and validating.
    state.raceNextAppCreate = true;
    const raced = await ensureFlyApp(client, {
      appName: 'inix-c-prod-raced',
      orgSlug: 'inixiative',
      network: 'inix-p-prod-raced',
    });
    expect(raced.name).toBe('inix-c-prod-raced');
    expect(raced.network).toBe('inix-p-prod-raced');

    // Listing filters by org_slug.
    const listed = await flyOperations['apps.list'](client, { orgSlug: 'inixiative' });
    expect(listed.map((a) => a.name).sort()).toEqual(['inix-c-prod-abc123', 'inix-c-prod-raced']);

    // Destroy with force sends ?force=true and removes the app.
    await flyOperations['apps.destroy'](client, { appName: 'inix-c-prod-abc123', force: true });
    expect(
      state.requests.some(
        (r) =>
          r.method === 'DELETE' &&
          r.path === '/apps/inix-c-prod-abc123' &&
          r.query === '?force=true',
      ),
    ).toBe(true);
    expect(await flyOperations['apps.read'](client, { appName: 'inix-c-prod-abc123' })).toBeNull();
  });

  it('keys every Fly operation by its own catalog key and sends each to its Machines path', async () => {
    expect(Object.keys(flyOperations).sort()).toEqual([
      'apps.create',
      'apps.destroy',
      'apps.list',
      'apps.read',
      'machines.create',
      'machines.destroy',
      'machines.list',
      'machines.read',
      'machines.start',
      'machines.suspend',
      'machines.wait',
      'volumes.create',
      'volumes.list',
    ]);
    expect(flyOperations['apps.create'].definition.timeoutMs).toBe(30_000);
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
