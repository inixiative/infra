import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '@inixiative/api-client';
import {
  type ArchiveDeployment,
  connectRailwayServiceToGitHub,
  ensureRailwayBucket,
  ensureRailwayBucketInstance,
  ensureRailwayDatabase,
  ensureRailwayProject,
  ensureRailwayVolume,
  fetchRailwayCliToken,
  fetchRailwayServiceVolume,
  makeBearerClient,
  RAILWAY_BUCKET_INSTANCE_REGION,
  railwayInfrastructureResourceServices as railway,
  railwayArchiveHostingServices as railwayArchive,
  railwayOperations,
  waitForRailwayWorkflow,
} from '../src/index.ts';
import { stubSend } from './stubSend.ts';

const FAKE_TOKEN = 'railway-test-token';

type Project = {
  id: string;
  name: string;
  workspaceId: string;
  environments: { id: string; name: string }[];
  buckets: { id: string; name: string }[];
  volumes: { id: string; name: string }[];
};

type Service = {
  id: string;
  projectId: string;
  name: string;
  image?: string;
  repo?: string;
  variables: Record<string, string>;
  deploymentId?: string;
  deploymentStatus?: string;
  domain?: string;
  volumeMounts: string[];
  attachedVolumes: { id: string; name: string; deletedAt: string | null }[];
  preDeployCommand?: string[];
  triggers: { id: string; repository: string; branch: string; provider: string }[];
};

const state = {
  projects: new Map<string, Project>(),
  services: new Map<string, Service>(),
  deployments: new Map<string, string>(),
  scheduledDeletes: [] as string[],
  deletedServices: [] as string[],
  stoppedDeployments: [] as string[],
  latestCommitDeploys: [] as { serviceId: string; environmentId: string; latestCommit: boolean }[],
  commitShaDeploys: [] as { serviceId: string; commitSha?: string }[],
  operations: [] as string[],
  serviceDomain: 'archive.up.railway.app',
  deployStatus: 'SUCCESS',
  failNext: undefined as string | undefined,
  rejectNext: undefined as
    | { operation: string; errors: Array<{ message: string; extensions?: { code?: string } }> }
    | undefined,
  pageSize: 100,
  queries: [] as string[],
  answerFalse: undefined as string | undefined,
  bucketCredentialsReady: true,
  bucketCredentialSets: 1,
  bucketInstances: {} as Record<
    string,
    { region: string; isCreated?: boolean; isDeleted?: boolean }
  >,
  unmergedChangesCount: 0,
  patches: [] as { environmentId: string; patch: unknown; commitMessage?: string }[],
  workspaces: [{ id: 'workspace-1', name: 'Team Workspace' }],
};

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}-${++idCounter}`;

const pagedEdges = <T>(items: T[], after: unknown) => {
  const start = after ? Number(after) : 0;
  const page = items.slice(start, start + state.pageSize);
  return {
    edges: page.map((node) => ({ node })),
    pageInfo: {
      hasNextPage: start + state.pageSize < items.length,
      endCursor: String(start + state.pageSize),
    },
  };
};

const operationOf = (query: string) =>
  [
    'projectScheduleDelete',
    'projectCreate',
    'projects',
    'serviceDelete',
    'serviceUpdate',
    'serviceCreate',
    'volumeUpdate',
    'volumeCreate',
    'environmentRename',
    'environmentPatchCommit',
    'environment',
    'variableCollectionUpsert',
    'variables',
    'serviceInstanceUpdate',
    'serviceInstanceDeployV2',
    'serviceInstanceDeploy',
    'serviceInstance',
    'deploymentTriggerCreate',
    'deploymentTriggers',
    'deploymentStop',
    'deployment',
    'serviceDomainCreate',
    'bucketS3Credentials',
    'bucketCreate',
    'apiToken',
    'service',
    'project',
  ].find((name) => new RegExp(`\\b${name}\\s*[({]`).test(query)) ?? 'unknown';

const resolveGraphql = (operation: string, variables: Record<string, unknown>) => {
  const input = (variables.input ?? {}) as Record<string, unknown>;
  const service = state.services.get(
    String(variables.serviceId ?? input.serviceId ?? variables.id),
  );

  switch (operation) {
    case 'apiToken':
      return { apiToken: { workspaces: state.workspaces } };
    case 'projects': {
      const all = [...state.projects.values()]
        .filter((project) => project.workspaceId === variables.workspaceId)
        .map((project) => ({
          id: project.id,
          name: project.name,
          environments: { edges: project.environments.map((node) => ({ node })) },
        }));
      return { projects: pagedEdges(all, variables.after) };
    }
    case 'projectCreate': {
      const project: Project = {
        id: nextId('project'),
        name: String(input.name),
        workspaceId: String(input.workspaceId),
        environments: [
          {
            id: nextId('env'),
            name: String(input.defaultEnvironmentName ?? 'production'),
          },
        ],
        buckets: [],
        volumes: [],
      };
      state.projects.set(project.id, project);
      return {
        projectCreate: {
          id: project.id,
          name: project.name,
          environments: { edges: project.environments.map((node) => ({ node })) },
        },
      };
    }
    case 'project': {
      const project = state.projects.get(String(variables.id));
      if (!project) return { project: null };
      const projectServices = [...state.services.values()].filter(
        (item) => item.projectId === project.id,
      );
      return {
        project: {
          services: pagedEdges(projectServices, variables.after),
          environments: pagedEdges(project.environments, variables.after),
          volumes: pagedEdges(project.volumes, variables.after),
          buckets: pagedEdges(project.buckets, variables.after),
        },
      };
    }
    case 'environmentRename': {
      for (const project of state.projects.values()) {
        const env = project.environments.find((candidate) => candidate.id === variables.id);
        if (env) env.name = String(variables.name);
      }
      return { environmentRename: { id: String(variables.id) } };
    }
    case 'serviceCreate': {
      const created: Service = {
        id: nextId('service'),
        projectId: String(input.projectId),
        name: String(input.name),
        variables: {},
        volumeMounts: [],
        attachedVolumes: [],
        triggers: [],
      };
      state.services.set(created.id, created);
      return { serviceCreate: { id: created.id } };
    }
    case 'service':
      return { service: service ? { projectId: service.projectId } : null };
    case 'serviceUpdate': {
      if (service) service.name = String(input.name);
      return { serviceUpdate: { id: service?.id ?? '', name: service?.name ?? '' } };
    }
    case 'serviceDelete': {
      const id = String(variables.id);
      if (!state.services.has(id)) return undefined;
      state.services.delete(id);
      state.deletedServices.push(id);
      return { serviceDelete: true };
    }
    case 'environment': {
      const mounts = [...state.services.values()].flatMap((item) =>
        item.volumeMounts.map((mountPath, index) => {
          const attached = item.attachedVolumes[index];
          return {
            serviceId: item.id,
            mountPath,
            deletedAt: attached?.deletedAt ?? null,
            volume: { id: attached?.id ?? '', name: attached?.name ?? '' },
          };
        }),
      );
      return {
        environment: {
          volumeInstances: pagedEdges(mounts, variables.after),
          unmergedChangesCount: state.unmergedChangesCount,
          config: { buckets: state.bucketInstances },
        },
      };
    }
    case 'environmentPatchCommit': {
      state.patches.push({
        environmentId: String(variables.environmentId),
        patch: variables.patch,
        commitMessage:
          typeof variables.commitMessage === 'string' ? variables.commitMessage : undefined,
      });
      const { buckets = {} } = variables.patch as {
        buckets?: Record<string, { region: string; isCreated?: boolean }>;
      };
      Object.assign(state.bucketInstances, buckets);
      return { environmentPatchCommit: 'patch-1' };
    }
    case 'volumeCreate': {
      const volumeId = nextId('vol');
      if (service) {
        service.volumeMounts.push(String(input.mountPath));
        service.attachedVolumes.push({
          id: volumeId,
          name: `${service.name}-vol`,
          deletedAt: null,
        });
        const project = state.projects.get(service.projectId);
        project?.volumes.push({ id: volumeId, name: `${service.name}-vol` });
      }
      return { volumeCreate: { id: volumeId } };
    }
    case 'volumeUpdate': {
      for (const project of state.projects.values()) {
        const volume = project.volumes.find((candidate) => candidate.id === variables.volumeId);
        if (volume) {
          volume.name = String(input.name);
          return { volumeUpdate: volume };
        }
      }
      return undefined;
    }
    case 'variables':
      return { variables: service?.variables ?? {} };
    case 'variableCollectionUpsert':
      if (service) Object.assign(service.variables, input.variables);
      return { variableCollectionUpsert: true };
    case 'serviceInstanceUpdate': {
      if (state.answerFalse === 'serviceInstanceUpdate') return { serviceInstanceUpdate: false };
      const update = variables.input as {
        source?: { image?: string; repo?: string };
        preDeployCommand?: string[];
      };
      if (service && update.source?.image) service.image = update.source.image;
      if (service && update.source?.repo) service.repo = update.source.repo;
      if (service && update.preDeployCommand) service.preDeployCommand = update.preDeployCommand;
      return { serviceInstanceUpdate: true };
    }
    case 'serviceInstanceDeployV2': {
      const deploymentId = nextId('dep');
      if (service) {
        service.deploymentId = deploymentId;
        service.deploymentStatus = state.deployStatus;
      }
      state.deployments.set(deploymentId, state.deployStatus);
      state.commitShaDeploys.push({
        serviceId: String(variables.serviceId),
        commitSha: typeof variables.commitSha === 'string' ? variables.commitSha : undefined,
      });
      return { serviceInstanceDeployV2: deploymentId };
    }
    case 'serviceInstanceDeploy': {
      if (state.answerFalse === 'serviceInstanceDeploy') return { serviceInstanceDeploy: false };
      state.latestCommitDeploys.push({
        serviceId: String(variables.serviceId),
        environmentId: String(variables.environmentId),
        latestCommit: Boolean(variables.latestCommit),
      });
      return { serviceInstanceDeploy: true };
    }
    case 'deployment': {
      const status = state.deployments.get(String(variables.id));
      return { deployment: status ? { status } : null };
    }
    case 'deploymentStop': {
      const id = String(variables.id);
      state.stoppedDeployments.push(id);
      state.deployments.set(id, 'STOPPED');
      for (const item of state.services.values()) {
        if (item.deploymentId === id) item.deploymentStatus = 'STOPPED';
      }
      return { deploymentStop: true };
    }
    case 'deploymentTriggers':
      return { deploymentTriggers: pagedEdges(service?.triggers ?? [], variables.after) };
    case 'deploymentTriggerCreate': {
      const trigger = {
        id: nextId('trig'),
        repository: String(input.repository),
        branch: String(input.branch),
        provider: 'github',
      };
      service?.triggers.push(trigger);
      return { deploymentTriggerCreate: { id: trigger.id } };
    }
    case 'serviceInstance':
      if (!service) return { serviceInstance: null };
      return {
        serviceInstance: {
          id: service.id,
          latestDeployment: service.deploymentStatus
            ? { id: service.deploymentId, status: service.deploymentStatus }
            : null,
          domains: { serviceDomains: service.domain ? [{ domain: service.domain }] : [] },
          source:
            service.repo || service.image ? { repo: service.repo, image: service.image } : null,
          preDeployCommand: service.preDeployCommand ?? null,
        },
      };
    case 'serviceDomainCreate':
      if (service) service.domain = state.serviceDomain;
      return { serviceDomainCreate: { domain: service?.domain } };
    case 'bucketCreate': {
      const project = state.projects.get(String(input.projectId));
      const bucket = { id: nextId('bkt'), name: String(input.name) };
      project?.buckets.push(bucket);
      return { bucketCreate: bucket };
    }
    case 'bucketS3Credentials':
      if (!state.bucketCredentialsReady) return { bucketS3Credentials: [] };
      return {
        bucketS3Credentials: Array.from({ length: state.bucketCredentialSets }, () => ({
          bucketName: `s3-${String(variables.bucketId)}`,
          accessKeyId: 'AKIA_TEST',
          secretAccessKey: 'SECRET_TEST',
          region: 'auto',
          endpoint: 'https://storage.railway.app',
          urlStyle: 'path',
        })),
      };
    case 'projectScheduleDelete':
      state.scheduledDeletes.push(String(variables.id));
      state.projects.delete(String(variables.id));
      return { projectScheduleDelete: true };
    default:
      return undefined;
  }
};

const railwayApi = async (request: Request): Promise<Response> => {
  if (request.headers.get('authorization') !== `Bearer ${FAKE_TOKEN}`) {
    return Response.json({ errors: [{ message: 'Not Authorized' }] });
  }
  const { query, variables } = (await request.json()) as {
    query: string;
    variables: Record<string, unknown>;
  };
  state.queries.push(query);
  const operation = operationOf(query);
  if (state.failNext === operation) {
    state.failNext = undefined;
    return new Response('unavailable', { status: 503 });
  }
  if (state.rejectNext?.operation === operation) {
    const { errors } = state.rejectNext;
    state.rejectNext = undefined;
    return Response.json({ errors });
  }
  state.operations.push(operation);
  const data = resolveGraphql(operation, variables);
  if (!data) {
    return Response.json({ errors: [{ message: `${operation} not found` }] });
  }
  return Response.json({ data });
};

const baseUrl = 'https://railway.test/graphql/v2';
const client = makeBearerClient({ token: async () => FAKE_TOKEN, baseUrl, send: railwayApi });

const makeDeployment = (ids: ArchiveDeployment['ids'] = {}): ArchiveDeployment => ({
  workspaceId: 'workspace-1',
  name: 'kingdom-archive-abc',
  imageVersion: '0.7.0',
  archiveToken: 'archive-token-at-least-32-characters-long',
  ids,
});

const resetState = () => {
  state.projects.clear();
  state.services.clear();
  state.deployments.clear();
  state.scheduledDeletes.length = 0;
  state.deletedServices.length = 0;
  state.stoppedDeployments.length = 0;
  state.latestCommitDeploys.length = 0;
  state.commitShaDeploys.length = 0;
  state.operations.length = 0;
  state.deployStatus = 'SUCCESS';
  state.failNext = undefined;
  state.rejectNext = undefined;
  state.pageSize = 100;
  state.queries.length = 0;
  state.answerFalse = undefined;
  state.bucketCredentialsReady = true;
  state.bucketCredentialSets = 1;
  state.bucketInstances = {};
  state.unmergedChangesCount = 0;
  state.patches.length = 0;
  state.workspaces = [{ id: 'workspace-1', name: 'Team Workspace' }];
};

describe('railwayArchiveHostingServices', () => {
  beforeEach(resetState);

  it('provisions pgvector Postgres with volume before deploy, then Archive service behind a domain', async () => {
    const ids = await railwayArchive.provisionDatabase(client, makeDeployment());
    const db = state.services.get(ids.databaseServiceId ?? '');
    expect(db).toMatchObject({
      name: 'archive-postgres',
      image: 'pgvector/pgvector:pg17',
      volumeMounts: ['/var/lib/postgresql/data'],
      deploymentStatus: 'SUCCESS',
    });
    expect(state.operations.indexOf('volumeCreate')).toBeLessThan(
      state.operations.indexOf('serviceInstanceDeployV2'),
    );
    expect(await railwayArchive.fetchDatabaseReadiness(client, makeDeployment(ids))).toBe(true);

    const { ids: withService, url } = await railwayArchive.provisionService(
      client,
      makeDeployment(ids),
    );
    expect(url).toBe('https://archive.up.railway.app');
    expect(await railwayArchive.fetchServiceReadiness(client, makeDeployment(withService))).toBe(
      true,
    );
    expect(
      await railwayArchive.fetchServiceFailureStatus(client, makeDeployment(withService)),
    ).toBe(false);
    expect(await railwayArchive.fetchWorkspaces(client)).toEqual([
      { id: 'workspace-1', name: 'Team Workspace' },
    ]);
  });

  it('deploys a new image, tracks status transitions, restores the previous image, and schedules project deletion', async () => {
    const ids = await railwayArchive.provisionDatabase(client, makeDeployment());
    const { ids: running } = await railwayArchive.provisionService(client, makeDeployment(ids));
    const deploying = await railwayArchive.deployImage(client, {
      ...makeDeployment(running),
      imageVersion: '0.8.0',
    });
    expect(await railwayArchive.fetchImageDeployStatus(client, makeDeployment(deploying))).toBe(
      'live',
    );
    state.deployments.set(deploying.deploymentId ?? '', 'DEPLOYING');
    expect(await railwayArchive.fetchImageDeployStatus(client, makeDeployment(deploying))).toBe(
      'deploying',
    );
    state.deployments.set(deploying.deploymentId ?? '', 'CRASHED');
    expect(await railwayArchive.fetchImageDeployStatus(client, makeDeployment(deploying))).toBe(
      'failed',
    );

    await railwayArchive.restoreImage(client, {
      ...makeDeployment(running),
      imageVersion: '0.7.0',
    });
    expect(state.services.get(running.serviceId ?? '')?.image).toBe(
      'ghcr.io/inixiative/archive:0.7.0',
    );

    await railwayArchive.destroyService(client, makeDeployment());
    expect(state.scheduledDeletes).toEqual([running.projectId ?? '']);
    await railwayArchive.destroyService(client, makeDeployment());
    expect(state.scheduledDeletes).toHaveLength(1);
  });

  it('maps GraphQL errors, extension codes, and null entities onto ApiError codes', async () => {
    state.rejectNext = {
      operation: 'projectCreate',
      errors: [
        {
          message: 'You are creating projects too quickly.',
          extensions: { code: 'BAD_USER_INPUT' },
        },
        { message: 'Try again shortly.' },
      ],
    };
    const throttleError = await railwayArchive
      .provisionDatabase(client, makeDeployment())
      .catch((error: unknown) => error);
    expect(throttleError).toBeInstanceOf(ApiError);
    expect(throttleError).toMatchObject({ code: 'provider_rate_limited' });
    expect((throttleError as ApiError).detail).toContain('Try again shortly.');

    state.rejectNext = {
      operation: 'apiToken',
      errors: [{ message: 'invalid input', extensions: { code: 'BAD_USER_INPUT' } }],
    };
    await expect(railwayArchive.fetchWorkspaces(client)).rejects.toMatchObject({
      code: 'invalid_request',
    });

    state.rejectNext = {
      operation: 'apiToken',
      errors: [{ message: 'nope', extensions: { code: 'FORBIDDEN' } }],
    };
    await expect(railwayArchive.fetchWorkspaces(client)).rejects.toMatchObject({
      code: 'provider_access_denied',
    });

    await expect(
      railwayOperations['deployments.read'](client, { deploymentId: 'nonexistent-dep' }),
    ).rejects.toMatchObject({ code: 'provider_not_found' });

    state.failNext = 'apiToken';
    await expect(railwayArchive.fetchWorkspaces(client)).rejects.toMatchObject({
      code: 'provider_failed',
      providerStatus: 503,
    });

    const ids = await railwayArchive.provisionDatabase(client, makeDeployment());
    const database = state.services.get(ids.databaseServiceId ?? '');
    if (database) database.deploymentStatus = 'CRASHED';
    await expect(
      railwayArchive.fetchDatabaseReadiness(client, makeDeployment(ids)),
    ).rejects.toMatchObject({ code: 'provider_deploy_failed', detail: 'CRASHED' });

    const wrong = makeBearerClient({ token: async () => 'wrong', baseUrl, send: railwayApi });
    await expect(railwayArchive.fetchWorkspaces(wrong)).rejects.toMatchObject({
      code: 'provider_authentication_expired',
    });
  });
});

describe('railwayInfrastructureResourceServices and shared Railway services', () => {
  beforeEach(resetState);

  it('provisions, checks status/unmetered usage, stops, wakes, lists, fails closed on egressAllowlist, and destroys', async () => {
    const workspaceId = 'workspace-1';
    await expect(
      railway.provisionInfrastructureResource(client, {
        workspaceId,
        spec: {
          name: 'blocked-egress',
          image: 'ghcr.io/example/worker:1.0.0',
          memoryMb: 1024,
          vcpus: 1,
          egressAllowlist: ['api.example.com'],
        },
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    await expect(
      railway.provisionInfrastructureResource(client, {
        spec: { name: 'nowhere', image: 'node:22', memoryMb: 1024, vcpus: 1 },
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    expect(state.operations).toEqual([]);

    const handle = await railway.provisionInfrastructureResource(client, {
      workspaceId,
      spec: {
        name: 'worker-host-1',
        image: 'ghcr.io/example/worker:1.0.0',
        memoryMb: 2048,
        vcpus: 2,
        region: 'us-east',
        env: { NODE_ENV: 'production' },
        volume: { name: 'data', mountPath: '/data' },
        port: { internalPort: 4500, publicHttps: true },
        healthcheckPath: '/health',
      },
    });
    expect(handle.provider).toBe('railway');
    expect(handle.region).toBeUndefined();
    expect(handle.url).toBe('https://archive.up.railway.app');

    const usage = await railway.fetchInfrastructureResourceUsage(client, handle);
    expect(usage).toMatchObject({ activeSeconds: 0, suspendedSeconds: 0, metered: false });

    await railway.suspendInfrastructureResource(client, handle);
    expect(state.stoppedDeployments).toHaveLength(1);
    expect((await railway.fetchInfrastructureResourceStatus(client, handle)).state).toBe('stopped');

    const woken = await railway.wakeInfrastructureResource(client, handle);
    expect(woken.metadata?.deploymentId).toBeDefined();

    expect(
      await railway.fetchInfrastructureResources(client, {
        projectId: handle.projectId ?? '',
        environmentId: handle.environmentId ?? '',
      }),
    ).toEqual([
      expect.objectContaining({
        externalId: handle.externalId,
        name: 'worker-host-1',
        state: 'running',
        url: 'https://archive.up.railway.app',
      }),
    ]);

    await expect(
      railway.fetchInfrastructureResourceStatus(client, {
        provider: 'railway',
        externalId: handle.externalId,
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });

    await railway.destroyInfrastructureResource(client, handle);
    expect(state.deletedServices).toEqual([handle.externalId]);
    await railway.destroyInfrastructureResource(client, handle);
  });

  it('pages connections, adopts projectId without environmentId, matches volume mountPath, deploys by commit, connects GitHub, and manages buckets', async () => {
    const handle = await railway.provisionInfrastructureResource(client, {
      workspaceId: 'workspace-1',
      spec: {
        name: 'web-api',
        image: 'node:22',
        memoryMb: 1024,
        vcpus: 1,
        volume: { name: 'uploads', mountPath: '/uploads' },
      },
    });

    const projectId = handle.projectId ?? '';
    const environmentId = handle.environmentId ?? '';
    const serviceId = handle.externalId;

    const beforeProjectCreates = state.operations.filter((op) => op === 'projectCreate').length;
    const ensured = await ensureRailwayProject(client, { name: 'different-name', projectId });
    expect(ensured).toEqual({ projectId, environmentId });
    expect(state.operations.filter((op) => op === 'projectCreate')).toHaveLength(
      beforeProjectCreates,
    );

    state.pageSize = 1;
    await ensureRailwayVolume(client, { projectId, environmentId, serviceId, mountPath: '/cache' });
    await ensureRailwayVolume(client, { projectId, environmentId, serviceId, mountPath: '/cache' });
    expect(state.services.get(serviceId)?.volumeMounts).toEqual(['/uploads', '/cache']);
    state.pageSize = 100;

    await railwayOperations['serviceInstances.deploy'](client, {
      serviceId,
      environmentId,
      commitSha: 'abc123',
    });
    expect(state.commitShaDeploys.at(-1)).toEqual({ serviceId, commitSha: 'abc123' });
    await railwayOperations['serviceInstances.deployLatestCommit'](client, {
      serviceId,
      environmentId,
      latestCommit: true,
    });
    expect(state.latestCommitDeploys).toEqual([{ serviceId, environmentId, latestCommit: true }]);

    const readInstance = () =>
      railwayOperations['serviceInstances.read'](client, { serviceId, environmentId });
    expect((await readInstance()).sourceRepo).toBeUndefined();
    await connectRailwayServiceToGitHub(client, {
      serviceId,
      environmentId,
      repo: 'inixiative/kingdom',
    });
    await connectRailwayServiceToGitHub(client, {
      serviceId,
      environmentId,
      repo: 'inixiative/kingdom',
    });
    expect((await readInstance()).sourceRepo).toBe('inixiative/kingdom');
    expect(state.services.get(serviceId)?.triggers).toEqual([
      {
        id: expect.any(String),
        repository: 'inixiative/kingdom',
        branch: 'main',
        provider: 'github',
      },
    ]);
    const { nodes: triggers } = await railwayOperations['deploymentTriggers.list'](client, {
      projectId,
      serviceId,
      environmentId,
    });
    expect(triggers[0]?.provider).toBe('github');

    const bucket = await ensureRailwayBucket(client, { projectId, name: 'assets' });
    const bucketAgain = await ensureRailwayBucket(client, { projectId, name: 'assets' });
    expect(bucketAgain.id).toBe(bucket.id);

    const credentials = await railwayOperations['bucketCredentials.read'](client, {
      bucketId: bucket.id,
      environmentId,
      projectId,
    });
    expect(credentials).toEqual({
      bucket: `s3-${bucket.id}`,
      accessKeyId: 'AKIA_TEST',
      secretAccessKey: 'SECRET_TEST',
      region: 'auto',
      endpoint: 'https://storage.railway.app',
      urlStyle: 'path',
    });
    state.bucketCredentialSets = 2;
    await expect(
      railwayOperations['bucketCredentials.read'](client, {
        bucketId: bucket.id,
        environmentId,
        projectId,
      }),
    ).rejects.toMatchObject({ code: 'conflict' });
    state.bucketCredentialSets = 1;

    const renamed = await railwayOperations['services.rename'](client, {
      serviceId,
      name: 'api-prod',
    });
    expect(renamed.name).toBe('api-prod');
    await railwayOperations['environments.rename'](client, { environmentId, name: 'prod' });
    expect(
      (await railwayOperations['environments.list'](client, { projectId })).nodes[0]?.name,
    ).toBe('prod');
    const { nodes: volumes } = await railwayOperations['volumes.list'](client, { projectId });
    const renamedVolume = await railwayOperations['volumes.rename'](client, {
      volumeId: volumes[0]?.id ?? '',
      name: 'data-vol',
    });
    expect(renamedVolume.name).toBe('data-vol');

    await expect(
      railwayOperations['projects.list'](client, { workspaceId: '' }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });

  it('sets and reads back a pre-deploy command, and reads an image source', async () => {
    const { projectId, environmentId } = await ensureRailwayProject(client, {
      name: 'predeploy',
      workspaceId: 'workspace-1',
    });
    const { id: serviceId } = await railwayOperations['services.create'](client, {
      projectId,
      environmentId,
      name: 'api',
    });
    const read = () =>
      railwayOperations['serviceInstances.read'](client, { serviceId, environmentId });
    expect((await read()).preDeployCommand).toEqual([]);
    await railwayOperations['serviceInstances.update'](client, {
      serviceId,
      environmentId,
      update: { preDeployCommand: ['bun run db:push'], source: { image: 'node:22' } },
    });
    expect(state.queries.at(-1)).toContain('ServiceInstanceUpdateInput!');
    const instance = await read();
    expect(instance.preDeployCommand).toEqual(['bun run db:push']);
    expect(instance.sourceImage).toBe('node:22');
    expect(instance.sourceRepo).toBeUndefined();
  });

  it('reads a pre-deploy command Railway stored as one string', async () => {
    const stub = stubSend(() =>
      Response.json({
        data: {
          serviceInstance: {
            latestDeployment: null,
            domains: { serviceDomains: [] },
            source: { repo: 'inixiative/kingdom', image: null },
            preDeployCommand: 'bun run migrate',
          },
        },
      }),
    );
    const stubClient = makeBearerClient({
      baseUrl,
      token: async () => FAKE_TOKEN,
      send: stub.send,
    });
    const instance = await railwayOperations['serviceInstances.read'](stubClient, {
      serviceId: 'svc-1',
      environmentId: 'env-1',
    });
    expect(instance).toMatchObject({
      sourceRepo: 'inixiative/kingdom',
      sourceImage: undefined,
      preDeployCommand: ['bun run migrate'],
    });
  });

  it('finds the volume attached to a service, ignoring deleted ones, and refuses two', async () => {
    const { projectId, environmentId } = await ensureRailwayProject(client, {
      name: 'volumes',
      workspaceId: 'workspace-1',
    });
    const { id: serviceId } = await railwayOperations['services.create'](client, {
      projectId,
      environmentId,
      name: 'db',
    });
    const find = () => fetchRailwayServiceVolume(client, { projectId, environmentId, serviceId });
    expect(await find()).toBeNull();
    await ensureRailwayVolume(client, { projectId, environmentId, serviceId, mountPath: '/data' });
    const attached = state.services.get(serviceId)?.attachedVolumes ?? [];
    expect(await find()).toEqual({ id: attached[0]?.id ?? '', name: 'db-vol' });

    const first = attached[0];
    if (first) first.deletedAt = '2026-11-01T00:00:00Z';
    expect(await find()).toBeNull();
    await ensureRailwayVolume(client, { projectId, environmentId, serviceId, mountPath: '/data' });
    expect(state.services.get(serviceId)?.volumeMounts).toEqual(['/data', '/data']);

    await ensureRailwayVolume(client, { projectId, environmentId, serviceId, mountPath: '/cache' });
    await expect(find()).rejects.toMatchObject({ code: 'conflict' });
  });

  it('creates a bucket instance in an environment once, refusing staged changes and a deleted instance', async () => {
    const environmentId = 'env-buckets';
    await ensureRailwayBucketInstance(client, { bucketId: 'bkt-a', environmentId });
    expect(state.patches).toEqual([
      {
        environmentId,
        patch: {
          buckets: { 'bkt-a': { region: RAILWAY_BUCKET_INSTANCE_REGION, isCreated: true } },
        },
        commitMessage: 'Provision storage bucket',
      },
    ]);
    await ensureRailwayBucketInstance(client, { bucketId: 'bkt-a', environmentId });
    expect(state.patches).toHaveLength(1);
    expect(state.queries.find((query) => query.includes('config('))).toContain(
      'environment(id: $id) { unmergedChangesCount config(decryptVariables: false) }',
    );

    state.unmergedChangesCount = 2;
    await expect(
      ensureRailwayBucketInstance(client, { bucketId: 'bkt-b', environmentId }),
    ).rejects.toMatchObject({ code: 'conflict' });
    state.unmergedChangesCount = 0;

    state.bucketInstances['bkt-c'] = { region: 'sjc', isDeleted: true };
    await expect(
      ensureRailwayBucketInstance(client, { bucketId: 'bkt-c', environmentId }),
    ).rejects.toMatchObject({ code: 'conflict' });
    expect(state.patches).toHaveLength(1);

    await ensureRailwayBucketInstance(client, { bucketId: 'bkt-d', environmentId, region: 'ams' });
    expect(state.patches.at(-1)?.patch).toEqual({
      buckets: { 'bkt-d': { region: 'ams', isCreated: true } },
    });
  });

  it('selects a field under environmentRename and pages buckets', async () => {
    const { projectId, environmentId } = await ensureRailwayProject(client, {
      name: 'queried',
      workspaceId: 'workspace-1',
    });
    await railwayOperations['environments.rename'](client, { environmentId, name: 'prod' });
    expect(state.queries.find((query) => query.includes('environmentRename'))).toContain(
      'environmentRename(id: $id, input: { name: $name }) { id }',
    );
    state.pageSize = 1;
    const first = await ensureRailwayBucket(client, { projectId, name: 'a' });
    await ensureRailwayBucket(client, { projectId, name: 'b' });
    expect((await ensureRailwayBucket(client, { projectId, name: 'a' })).id).toBe(first.id);
    expect(state.queries.find((query) => query.includes('buckets('))).toContain(
      'buckets(first: $first, after: $after) { edges { node { id name } } pageInfo { hasNextPage endCursor } }',
    );
  });

  it('answers what main retried as provider_temporarily_unavailable', async () => {
    const { projectId, environmentId } = await ensureRailwayProject(client, {
      name: 'flaky',
      workspaceId: 'workspace-1',
    });
    const serviceId = (
      await railwayOperations['services.create'](client, {
        projectId,
        environmentId,
        name: 'svc',
      })
    ).id;
    const temporarilyUnavailable = { code: 'provider_temporarily_unavailable' };

    state.rejectNext = {
      operation: 'apiToken',
      errors: [{ message: 'Problem processing request' }],
    };
    await expect(railwayArchive.fetchWorkspaces(client)).rejects.toMatchObject(
      temporarilyUnavailable,
    );
    state.rejectNext = {
      operation: 'apiToken',
      errors: [{ message: 'boom', extensions: { code: 'INTERNAL_SERVER_ERROR' } }],
    };
    await expect(railwayArchive.fetchWorkspaces(client)).rejects.toMatchObject(
      temporarilyUnavailable,
    );
    state.rejectNext = { operation: 'apiToken', errors: [{ message: 'Project already exists' }] };
    await expect(railwayArchive.fetchWorkspaces(client)).rejects.toMatchObject({
      code: 'provider_failed',
    });

    state.answerFalse = 'serviceInstanceUpdate';
    await expect(
      railwayOperations['serviceInstances.update'](client, {
        serviceId,
        environmentId,
        update: { source: { image: 'node:22' } },
      }),
    ).rejects.toMatchObject(temporarilyUnavailable);
    state.answerFalse = 'serviceInstanceDeploy';
    await expect(
      railwayOperations['serviceInstances.deployLatestCommit'](client, {
        serviceId,
        environmentId,
      }),
    ).rejects.toMatchObject(temporarilyUnavailable);

    state.bucketCredentialsReady = false;
    await expect(
      railwayOperations['bucketCredentials.read'](client, {
        bucketId: 'bkt-1',
        environmentId,
        projectId,
      }),
    ).rejects.toMatchObject(temporarilyUnavailable);
  });

  it('keys every Railway operation by its own catalog key', () => {
    for (const [key, operation] of Object.entries(railwayOperations)) {
      expect(key).toBe(operation.definition.key);
      expect(operation.definition.response).toBe('graphql');
    }
    expect(Object.keys(railwayOperations)).toHaveLength(37);
  });
});

describe('Railway operations template init uses in place of the CLI', () => {
  type Graphql = { query: string; variables?: Record<string, unknown> };
  const graphqlClient = (answer: (body: Graphql) => unknown) => {
    const stub = stubSend((request) => Response.json({ data: answer(request.body as Graphql) }));
    return {
      bodies: () => stub.requests.map((request) => request.body as Graphql),
      client: makeBearerClient({ baseUrl, token: async () => FAKE_TOKEN, send: stub.send }),
    };
  };

  it('lists a user token’s workspaces through me, which apiToken refuses', async () => {
    const { bodies, client } = graphqlClient(() => ({
      me: { workspaces: [{ id: 'ws-1', name: 'Personal', plan: 'HOBBY' }] },
    }));
    expect(await railwayOperations['userWorkspaces.list'](client, {})).toEqual([
      { id: 'ws-1', name: 'Personal' },
    ]);
    expect(bodies()[0]?.query).toBe('query { me { workspaces { id name } } }');
  });

  it('creates an environment, duplicating a source when given, and deletes one', async () => {
    const { bodies, client } = graphqlClient(({ query }) =>
      query.includes('environmentCreate')
        ? { environmentCreate: { id: 'env-2', name: 'staging' } }
        : { environmentDelete: true },
    );
    expect(
      await railwayOperations['environments.create'](client, {
        projectId: 'p-1',
        name: 'staging',
        sourceEnvironmentId: 'env-1',
      }),
    ).toEqual({ id: 'env-2', name: 'staging' });
    await railwayOperations['environments.delete'](client, { environmentId: 'env-3' });
    expect(bodies()).toEqual([
      {
        query:
          'mutation($input: EnvironmentCreateInput!) { environmentCreate(input: $input) { id name } }',
        variables: { input: { projectId: 'p-1', name: 'staging', sourceEnvironmentId: 'env-1' } },
      },
      {
        query: 'mutation($id: String!) { environmentDelete(id: $id) }',
        variables: { id: 'env-3' },
      },
    ]);
    expect(railwayOperations['environments.create'].definition.timeoutMs).toBe(30_000);

    const refused = graphqlClient(() => ({ environmentDelete: false }));
    await expect(
      railwayOperations['environments.delete'](refused.client, { environmentId: 'env-3' }),
    ).rejects.toMatchObject({ code: 'provider_temporarily_unavailable' });
  });

  it('reads variables rendered unless asked for references', async () => {
    const { bodies, client } = graphqlClient(() => ({
      variables: { REDIS_URL: 'redis://default:pw@redis.railway.internal:6379' },
    }));
    const ids = { projectId: 'p-1', environmentId: 'env-1', serviceId: 's-1' };
    expect(await railwayOperations['variables.read'](client, ids)).toEqual({
      REDIS_URL: 'redis://default:pw@redis.railway.internal:6379',
    });
    await railwayOperations['variables.read'](client, { ...ids, unrendered: true });
    expect(bodies()[0]?.query).toBe(
      'query($projectId: String!, $environmentId: String!, $serviceId: String, $unrendered: Boolean) { variables(projectId: $projectId, environmentId: $environmentId, serviceId: $serviceId, unrendered: $unrendered) }',
    );
    expect(bodies().map((body) => body.variables?.unrendered)).toEqual([false, true]);
  });

  const redisTemplate = {
    id: 'tpl-redis',
    name: 'Redis',
    serializedConfig: {
      services: {
        'svc-key': {
          name: 'Redis',
          source: { image: 'redis:8' },
          variables: {
            REDIS_PASSWORD: { defaultValue: '${{ secret(32) }}', isOptional: false },
            REDISPORT: { defaultValue: '6379', isOptional: false },
            NOTE: { isOptional: true },
            GONE: null,
          },
        },
      },
    },
  };

  const databaseApi = (options: { workflow?: string[]; addServices?: number } = {}) => {
    const services = [{ id: 's-api', name: 'api' }];
    const workflow = [...(options.workflow ?? ['Running', 'Complete'])];
    return graphqlClient(({ query, variables }) => {
      if (query.includes('services(')) return { project: { services: pagedEdges(services, null) } };
      if (query.includes('template(')) return { template: redisTemplate };
      if (query.includes('templateDeployV2')) {
        for (let index = 0; index < (options.addServices ?? 1); index++)
          services.push({ id: `s-redis-${index}`, name: 'Redis' });
        return { templateDeployV2: { projectId: 'p-1', workflowId: 'wf-1' } };
      }
      if (query.includes('workflowStatus'))
        return { workflowStatus: { status: workflow.shift() ?? 'Complete', error: 'boom' } };
      if (query.includes('serviceUpdate')) {
        const service = services.find((candidate) => candidate.id === variables?.id);
        if (service) service.name = String((variables?.input as { name: string }).name);
        return { serviceUpdate: service };
      }
      return undefined;
    });
  };

  it('adds a database from Railway’s template the way `railway add -d` does, then names it', async () => {
    const { bodies, client } = databaseApi();
    const input = {
      projectId: 'p-1',
      environmentId: 'env-1',
      database: 'redis',
      name: 'app-prod-redis',
    } as const;
    expect(await ensureRailwayDatabase(client, input, { intervalMs: 1 })).toEqual({
      id: 's-redis-0',
      name: 'app-prod-redis',
    });
    const sent = bodies();
    expect(sent.map((body) => body.query)).toEqual([
      'query($id: String!, $first: Int, $after: String) { project(id: $id) { services(first: $first, after: $after) { edges { node { id name } } pageInfo { hasNextPage endCursor } } } }',
      'query($code: String!) { template(code: $code) { id name serializedConfig } }',
      'mutation($input: TemplateDeployV2Input!) { templateDeployV2(input: $input) { projectId workflowId } }',
      'query($workflowId: String!) { workflowStatus(workflowId: $workflowId) { status error } }',
      'query($workflowId: String!) { workflowStatus(workflowId: $workflowId) { status error } }',
      'query($id: String!, $first: Int, $after: String) { project(id: $id) { services(first: $first, after: $after) { edges { node { id name } } pageInfo { hasNextPage endCursor } } } }',
      'mutation($id: String!, $input: ServiceUpdateInput!) { serviceUpdate(id: $id, input: $input) { id name } }',
    ]);
    expect(sent[1]?.variables).toEqual({ code: 'redis' });
    expect(sent[2]?.variables).toEqual({
      input: {
        projectId: 'p-1',
        environmentId: 'env-1',
        templateId: 'tpl-redis',
        serializedConfig: {
          services: {
            'svc-key': {
              name: 'Redis',
              source: { image: 'redis:8' },
              variables: {
                REDIS_PASSWORD: {
                  defaultValue: '${{ secret(32) }}',
                  isOptional: false,
                  value: '${{ secret(32) }}',
                },
                REDISPORT: { defaultValue: '6379', isOptional: false, value: '6379' },
                NOTE: { isOptional: true },
                GONE: null,
              },
            },
          },
        },
      },
    });

    const again = bodies().length;
    expect(await ensureRailwayDatabase(client, input)).toEqual({
      id: 's-redis-0',
      name: 'app-prod-redis',
    });
    expect(bodies().length).toBe(again + 1);
  });

  it('refuses a database whose workflow failed, added nothing, or added more than one service', async () => {
    const input = {
      projectId: 'p-1',
      environmentId: 'env-1',
      database: 'redis',
      name: 'r',
    } as const;
    await expect(
      ensureRailwayDatabase(databaseApi({ workflow: ['Error'] }).client, input),
    ).rejects.toMatchObject({ code: 'provider_deploy_failed', detail: 'boom' });
    await expect(
      ensureRailwayDatabase(databaseApi({ addServices: 0 }).client, input, { intervalMs: 1 }),
    ).rejects.toMatchObject({ code: 'provider_failed' });
    await expect(
      ensureRailwayDatabase(databaseApi({ addServices: 2 }).client, input, { intervalMs: 1 }),
    ).rejects.toMatchObject({ code: 'conflict' });
  });

  it('refuses a required template variable with no default and no value', async () => {
    const { client } = graphqlClient(({ query }) =>
      query.includes('services(')
        ? { project: { services: pagedEdges([], null) } }
        : {
            template: {
              id: 't',
              name: 'Custom',
              serializedConfig: {
                services: { a: { variables: { TOKEN: { isOptional: false } } } },
              },
            },
          },
    );
    await expect(
      ensureRailwayDatabase(client, {
        projectId: 'p-1',
        environmentId: 'env-1',
        database: 'postgres',
        name: 'pg',
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });

  it('waits for a workflow through NotFound and Running, and gives up at the deadline', async () => {
    const { client } = graphqlClient(() => ({ workflowStatus: { status: 'Running' } }));
    await expect(
      waitForRailwayWorkflow(client, { workflowId: 'wf' }, { intervalMs: 5, waitMs: 12 }),
    ).rejects.toMatchObject({ code: 'provider_temporarily_unavailable', providerStatus: 408 });
    const statuses = ['NotFound', 'Running', 'Complete'];
    const settled = graphqlClient(() => ({ workflowStatus: { status: statuses.shift() } }));
    await waitForRailwayWorkflow(settled.client, { workflowId: 'wf' }, { intervalMs: 1 });
    expect(statuses).toEqual([]);
  });
});

describe('fetchRailwayCliToken', () => {
  let directory = '';
  afterEach(async () => {
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  const nowMs = 1_800_000_000_000;
  const now = () => nowMs;
  const login = (user: Record<string, unknown>) => JSON.stringify({ user, projects: {} });

  it('reads a fresh OAuth access token without running the CLI', async () => {
    directory = await mkdtemp(join(tmpdir(), 'railway-cli-'));
    const configPath = join(directory, 'config.json');
    await writeFile(
      configPath,
      login({ accessToken: 'fresh', refreshToken: 'r', tokenExpiresAt: nowMs / 1000 + 3600 }),
    );
    const command = join(directory, 'no-such-railway-cli');
    expect(await fetchRailwayCliToken({ configPath, command, now })).toBe('fresh');
  });

  it('reads a legacy token, which never expires', async () => {
    directory = await mkdtemp(join(tmpdir(), 'railway-cli-'));
    const configPath = join(directory, 'config.json');
    await writeFile(configPath, login({ token: 'legacy' }));
    expect(await fetchRailwayCliToken({ configPath, now })).toBe('legacy');
  });

  it('lets the CLI refresh an expiring login, then reads what it stored', async () => {
    directory = await mkdtemp(join(tmpdir(), 'railway-cli-'));
    const configPath = join(directory, 'config.json');
    await writeFile(
      configPath,
      login({ accessToken: 'stale', refreshToken: 'r1', tokenExpiresAt: nowMs / 1000 + 30 }),
    );
    const refreshed = login({
      accessToken: 'refreshed',
      refreshToken: 'r2',
      tokenExpiresAt: nowMs / 1000 + 3600,
    });
    const command = join(directory, 'railway');
    await writeFile(
      command,
      `#!/bin/sh\n[ "$1 $2" = "whoami --json" ] || exit 1\ncat > '${configPath}' <<'JSON'\n${refreshed}\nJSON\necho '{}'\n`,
    );
    await chmod(command, 0o755);
    expect(await fetchRailwayCliToken({ configPath, command, now })).toBe('refreshed');
  });

  it('is an expired login when the CLI cannot refresh it', async () => {
    directory = await mkdtemp(join(tmpdir(), 'railway-cli-'));
    const configPath = join(directory, 'config.json');
    await writeFile(configPath, login({ accessToken: 'stale', tokenExpiresAt: nowMs / 1000 }));
    const command = join(directory, 'railway');
    await writeFile(command, '#!/bin/sh\nexit 1\n');
    await chmod(command, 0o755);
    await expect(fetchRailwayCliToken({ configPath, command, now })).rejects.toMatchObject({
      code: 'provider_authentication_expired',
    });
  });

  it('says the CLI is not installed when there is no login and no CLI', async () => {
    directory = await mkdtemp(join(tmpdir(), 'railway-cli-'));
    await expect(
      fetchRailwayCliToken({
        configPath: join(directory, 'missing.json'),
        command: join(directory, 'no-such-railway-cli'),
        now,
      }),
    ).rejects.toMatchObject({ code: 'cli_not_installed' });
  });
});
