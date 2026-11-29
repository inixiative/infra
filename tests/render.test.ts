import { beforeEach, describe, expect, it } from 'bun:test';
import {
  type ArchiveDeployment,
  makeBearerClient,
  renderInfrastructureResourceServices as render,
  renderArchiveHostingServices as renderArchive,
  renderOperations,
  renderPlanForMemoryMb,
} from '../src/index.ts';

const FAKE_TOKEN = 'render-test-token';

type Owner = { id: string; name: string; email: string };
type Postgres = { id: string; name: string; ownerId: string; status: string };
type Service = {
  id: string;
  name: string;
  ownerId: string;
  suspended: 'suspended' | 'not_suspended';
  image: { imagePath: string };
  serviceDetails: { url?: string; region: string; plan: string; healthCheckPath?: string };
};

const state = {
  owners: [{ id: 'tea-1', name: 'Team Workspace', email: 'team@example.com' }] as Owner[],
  postgres: new Map<string, Postgres>(),
  services: new Map<string, Service>(),
  deploys: new Map<string, { id: string; status: string; imageUrl?: string }>(),
  requests: [] as { method: string; path: string; body?: unknown }[],
  serviceUrl: 'https://archive.onrender.com',
  deployStatus: 'live' as string | null,
  databaseChecksUntilAvailable: 1,
  repeatOwnerCursor: false,
  accepts: [] as (string | null)[],
};

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}-${++idCounter}`;

const renderApi = async (request: Request): Promise<Response> => {
  state.accepts.push(request.headers.get('accept'));
  if (request.headers.get('authorization') !== `Bearer ${FAKE_TOKEN}`) {
    return Response.json({ message: 'unauthorized' }, { status: 401 });
  }
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/v1/, '');
  const body =
    request.method === 'POST' || request.method === 'PATCH'
      ? await request.json().catch(() => undefined)
      : undefined;
  state.requests.push({ method: request.method, path, body });

  const [, collection, rawId, child, grandChild] = path.split('/');
  const id = rawId ? decodeURIComponent(rawId) : undefined;

  if (collection === 'owners' && request.method === 'GET') {
    const limit = Number(url.searchParams.get('limit') ?? 20);
    const start = state.repeatOwnerCursor ? 0 : Number(url.searchParams.get('cursor') ?? 0);
    return Response.json(
      state.owners.slice(start, start + limit).map((owner, index) => ({
        owner,
        cursor: state.repeatOwnerCursor ? 'stuck-cursor' : String(start + index + 1),
      })),
    );
  }

  const matchesQuery = (item: { name: string; ownerId: string }) =>
    (url.searchParams.get('name') === null || item.name === url.searchParams.get('name')) &&
    item.ownerId === url.searchParams.get('ownerId');

  if (collection === 'postgres') {
    if (request.method === 'GET' && !id) {
      return Response.json(
        [...state.postgres.values()]
          .filter(matchesQuery)
          .map((postgres) => ({ postgres, cursor: 'c' })),
      );
    }
    if (request.method === 'POST') {
      const input = body as { name: string; ownerId: string };
      const postgres: Postgres = {
        id: nextId('dpg'),
        name: input.name,
        ownerId: input.ownerId,
        status: 'creating',
      };
      state.postgres.set(postgres.id, postgres);
      return Response.json(postgres, { status: 201 });
    }
    const postgres = id ? state.postgres.get(id) : undefined;
    if (!postgres) return Response.json({ message: 'not found' }, { status: 404 });
    if (request.method === 'DELETE') {
      state.postgres.delete(postgres.id);
      return new Response(null, { status: 204 });
    }
    if (child === 'connection-info') {
      return Response.json({
        internalConnectionString: `postgresql://archive:secret@${postgres.id}/archive`,
      });
    }
    if (state.databaseChecksUntilAvailable-- <= 0) postgres.status = 'available';
    return Response.json(postgres);
  }

  if (collection === 'services') {
    if (request.method === 'GET' && !id) {
      return Response.json(
        [...state.services.values()]
          .filter(matchesQuery)
          .map((service) => ({ service, cursor: 'c' })),
      );
    }
    if (request.method === 'POST' && !id) {
      const input = body as {
        type: string;
        name: string;
        ownerId: string;
        image: { imagePath: string };
        serviceDetails: { region: string; plan: string; healthCheckPath?: string };
      };
      const service: Service = {
        id: nextId('srv'),
        name: input.name,
        ownerId: input.ownerId,
        suspended: 'not_suspended',
        image: { imagePath: input.image.imagePath },
        serviceDetails: {
          url: input.type === 'web_service' ? state.serviceUrl : undefined,
          region: input.serviceDetails.region,
          plan: input.serviceDetails.plan,
          healthCheckPath: input.serviceDetails.healthCheckPath,
        },
      };
      state.services.set(service.id, service);
      return Response.json({ service, deployId: nextId('dep') }, { status: 201 });
    }

    const service = id ? state.services.get(id) : undefined;
    if (!service) return Response.json({ message: 'not found' }, { status: 404 });

    if (child === 'suspend' && request.method === 'POST') {
      service.suspended = 'suspended';
      return new Response(null, { status: 204 });
    }
    if (child === 'resume' && request.method === 'POST') {
      service.suspended = 'not_suspended';
      return new Response(null, { status: 204 });
    }
    if (request.method === 'DELETE') {
      state.services.delete(service.id);
      return new Response(null, { status: 204 });
    }
    if (request.method === 'PATCH') {
      const input = body as { image?: { imagePath: string } };
      if (input.image) service.image = { imagePath: input.image.imagePath };
      return Response.json(service);
    }
    if (child === 'deploys' && request.method === 'POST') {
      const deploy = {
        id: nextId('dep'),
        status: state.deployStatus ?? 'live',
        imageUrl: (body as { imageUrl?: string }).imageUrl,
      };
      state.deploys.set(deploy.id, deploy);
      return Response.json(deploy, { status: 201 });
    }
    if (child === 'deploys' && grandChild) {
      const deploy = state.deploys.get(decodeURIComponent(grandChild));
      return deploy
        ? Response.json(deploy)
        : Response.json({ message: 'not found' }, { status: 404 });
    }
    if (child === 'deploys') {
      return Response.json(state.deployStatus ? [{ deploy: { status: state.deployStatus } }] : []);
    }
    return Response.json(service);
  }

  return Response.json({ message: 'not found' }, { status: 404 });
};

const baseUrl = 'https://render.test/v1';
const client = makeBearerClient({ token: async () => FAKE_TOKEN, baseUrl, send: renderApi });

const makeDeployment = (ids: ArchiveDeployment['ids'] = {}): ArchiveDeployment => ({
  workspaceId: 'tea-1',
  name: 'kingdom-archive-abc',
  imageVersion: '0.7.0',
  archiveToken: 'archive-token-at-least-32-characters-long',
  ids,
});

const resetState = () => {
  state.owners = [{ id: 'tea-1', name: 'Team Workspace', email: 'team@example.com' }];
  state.postgres.clear();
  state.services.clear();
  state.deploys.clear();
  state.requests.length = 0;
  state.deployStatus = 'live';
  state.databaseChecksUntilAvailable = 1;
  state.repeatOwnerCursor = false;
};

describe('renderArchiveHostingServices', () => {
  beforeEach(resetState);

  it('provisions Postgres, polls readiness, provisions service, upgrades image, and tears down', async () => {
    const ids = await renderArchive.provisionDatabase(client, makeDeployment());
    expect(await renderArchive.fetchDatabaseReadiness(client, makeDeployment(ids))).toBe(false);
    expect(await renderArchive.fetchDatabaseReadiness(client, makeDeployment(ids))).toBe(true);

    const { ids: running, url } = await renderArchive.provisionService(client, makeDeployment(ids));
    expect(url).toBe(state.serviceUrl);
    expect(await renderArchive.fetchServiceReadiness(client, makeDeployment(running))).toBe(true);
    expect(await renderArchive.fetchServiceFailureStatus(client, makeDeployment(running))).toBe(
      false,
    );

    const adopted = await renderArchive.provisionService(client, makeDeployment({}));
    expect(adopted.ids.serviceId).toBe(running.serviceId);
    expect(adopted.url).toBe(state.serviceUrl);

    const deploying = await renderArchive.deployImage(client, {
      ...makeDeployment(running),
      imageVersion: '0.8.0',
    });
    expect(await renderArchive.fetchImageDeployStatus(client, makeDeployment(deploying))).toBe(
      'live',
    );
    const depRecord = state.deploys.get(deploying.deploymentId ?? '');
    if (depRecord) depRecord.status = 'update_failed';
    expect(await renderArchive.fetchImageDeployStatus(client, makeDeployment(deploying))).toBe(
      'failed',
    );

    state.deployStatus = 'build_failed';
    await expect(
      renderArchive.fetchServiceReadiness(client, makeDeployment(running)),
    ).rejects.toMatchObject({ code: 'provider_deploy_failed', detail: 'build_failed' });
    expect(await renderArchive.fetchServiceFailureStatus(client, makeDeployment(running))).toBe(
      true,
    );

    await renderArchive.destroyService(client, makeDeployment());
    expect(state.services.size).toBe(0);
    expect(state.postgres.size).toBe(0);
    await renderArchive.destroyService(client, makeDeployment(running));
  });

  it('refuses a missing id or archive token before calling Render', async () => {
    await expect(
      renderArchive.fetchDatabaseReadiness(client, makeDeployment()),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    await expect(
      renderArchive.provisionService(client, {
        ...makeDeployment({ databaseId: 'dpg-x' }),
        archiveToken: undefined,
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });

  it('paginates owners, guards against repeated cursors, and maps bad token to provider_authentication_expired', async () => {
    state.owners = Array.from({ length: 101 }, (_, index) => ({
      id: `tea-${index}`,
      name: index === 100 ? '' : `Workspace ${index}`,
      email: `owner${index}@example.com`,
    }));
    const workspaces = await renderArchive.fetchWorkspaces(client);
    expect(workspaces).toHaveLength(101);
    expect(workspaces[100]).toEqual({ id: 'tea-100', name: 'owner100@example.com' });

    state.repeatOwnerCursor = true;
    await expect(renderArchive.fetchWorkspaces(client)).rejects.toMatchObject({
      code: 'provider_invalid_response',
    });

    const wrong = makeBearerClient({ token: async () => 'wrong', baseUrl, send: renderApi });
    await expect(renderArchive.fetchWorkspaces(wrong)).rejects.toMatchObject({
      code: 'provider_authentication_expired',
      providerStatus: 401,
      detail: 'unauthorized',
    });
    expect(state.accepts.every((accept) => accept === 'application/json')).toBe(true);
  });
});

describe('renderInfrastructureResourceServices', () => {
  beforeEach(resetState);

  it('omits healthCheckPath on background_worker, reports provisioning on empty deploys, returns metered=false, and maps plan tiers', async () => {
    const workspaceId = 'tea-1';
    const spec = { image: 'ghcr.io/example/worker:1.0.0', memoryMb: 2048, vcpus: 1 };

    await expect(
      render.provisionInfrastructureResource(client, {
        workspaceId,
        spec: { ...spec, name: 'egress-worker', egressAllowlist: ['api.example.com'] },
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });

    const workerHandle = await render.provisionInfrastructureResource(client, {
      workspaceId,
      spec: {
        ...spec,
        name: 'bg-worker-1',
        memoryMb: 16_384,
        vcpus: 4,
        healthcheckPath: '/health',
      },
    });
    expect(state.services.get(workerHandle.externalId)?.serviceDetails.plan).toBe('pro_max');
    expect(
      state.services.get(workerHandle.externalId)?.serviceDetails.healthCheckPath,
    ).toBeUndefined();
    expect(renderPlanForMemoryMb(32_768).id).toBe('pro_ultra');
    expect(renderPlanForMemoryMb(65_536).id).toBe('pro_ultra');

    state.deployStatus = null;
    expect(await render.fetchInfrastructureResourceStatus(client, workerHandle)).toMatchObject({
      state: 'provisioning',
      providerState: 'provisioning',
    });

    state.deployStatus = 'live';
    const webHandle = await render.provisionInfrastructureResource(client, {
      workspaceId,
      spec: {
        ...spec,
        name: 'web-worker-1',
        port: { internalPort: 4500, publicHttps: true },
        healthcheckPath: '/health',
      },
    });
    expect(state.services.get(webHandle.externalId)?.serviceDetails.healthCheckPath).toBe(
      '/health',
    );

    await render.suspendInfrastructureResource(client, webHandle);
    expect((await render.fetchInfrastructureResourceStatus(client, webHandle)).state).toBe(
      'suspended',
    );
    expect(await render.fetchInfrastructureResourceUsage(client, webHandle)).toMatchObject({
      activeSeconds: 0,
      suspendedSeconds: 0,
      metered: false,
    });

    expect(await render.fetchInfrastructureResources(client, { workspaceId })).toEqual([
      expect.objectContaining({ externalId: workerHandle.externalId, name: 'bg-worker-1' }),
      expect.objectContaining({ externalId: webHandle.externalId, state: 'suspended' }),
    ]);

    await render.wakeInfrastructureResource(client, webHandle);
    expect((await render.fetchInfrastructureResourceStatus(client, webHandle)).state).toBe(
      'running',
    );

    await render.destroyInfrastructureResource(client, webHandle);
    await render.destroyInfrastructureResource(client, webHandle);
    expect(state.services.has(webHandle.externalId)).toBe(false);
  });

  it('keys every Render operation by its own catalog key', () => {
    for (const [key, operation] of Object.entries(renderOperations)) {
      expect(key).toBe(operation.definition.key);
    }
    expect(Object.keys(renderOperations)).toHaveLength(16);
  });
});
