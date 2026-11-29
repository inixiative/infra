import { afterEach, describe, expect, it } from 'bun:test';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeBearerClient } from '../src/core/makeBearerClient.ts';
import {
  ensureInfisicalFolder,
  ensureInfisicalProject,
  ensureInfisicalRailwayConnection,
  ensureInfisicalRailwaySync,
  ensureInfisicalSecretImport,
  ensureInfisicalVercelSync,
  fetchInfisicalCliToken,
  INFISICAL_API_URL,
  infisicalOperations,
  infisicalProjectSlug,
  renameInfisicalEnvironment,
} from '../src/infisical/index.ts';
import { stubSend } from './stubSend.ts';

const project = {
  id: '7a89b462-5b84-4040-afe2-26dc978ef5e4',
  name: 'template',
  slug: 'template',
  orgId: '8a62097b-1c14-4f0e-98fe-b743fdaf2ab4',
  environments: [
    { name: 'Development', slug: 'dev', id: 'd85c0e66-c584-4f71-a8f9-b5a963325875' },
    { name: 'Staging', slug: 'staging', id: '09b58872-877a-42fa-b690-04af9ddeefe9' },
    { name: 'Production', slug: 'prod', id: '7833de7f-142c-4604-94c5-87e6e418678f' },
  ],
};

const clientWith = (answer: Parameters<typeof stubSend>[0]) => {
  const stub = stubSend(answer);
  return {
    ...stub,
    client: makeBearerClient({
      baseUrl: INFISICAL_API_URL,
      token: async () => 'synthetic-token',
      send: stub.send,
    }),
  };
};
const calls = (requests: { method: string; path: string }[]) =>
  requests.map((request) => `${request.method} ${request.path}`);

describe('infisical operations', () => {
  it('reads a project with its environments under /api', async () => {
    const { requests, client } = clientWith(() => Response.json({ project }));
    expect(await infisicalOperations['projects.read'](client, { projectId: project.id })).toEqual(
      project,
    );
    expect(requests[0]?.path).toBe(`/api/v1/projects/${project.id}`);
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer synthetic-token');
  });

  it('reads one secret value', async () => {
    const { requests, client } = clientWith(() =>
      Response.json({ secret: { secretKey: 'API_URL', secretValue: 'https://api.example.test' } }),
    );
    expect(
      await infisicalOperations['secrets.read'](client, {
        projectId: project.id,
        environment: 'prod',
        secretName: 'API_URL',
      }),
    ).toBe('https://api.example.test');
    expect(requests[0]?.path).toBe('/api/v4/secrets/API_URL');
    expect(requests[0]?.query.get('secretPath')).toBe('/');
  });

  it('lists a path’s secrets with values, references expanded and imports, the way `infisical secrets` does', async () => {
    const { requests, client } = clientWith(() =>
      Response.json({
        secrets: [{ id: 's1', secretKey: 'VITE_APP', secretValue: 'web', type: 'shared' }],
        imports: [
          {
            secretPath: '/shared',
            environment: 'prod',
            folderId: 'f1',
            secrets: [{ secretKey: 'VITE_API_URL', secretValue: 'https://api.example.test' }],
          },
        ],
      }),
    );
    expect(
      await infisicalOperations['secrets.list'](client, {
        projectId: project.id,
        environment: 'prod',
        secretPath: '/web',
      }),
    ).toEqual({
      secrets: [{ secretKey: 'VITE_APP', secretValue: 'web' }],
      imports: [
        {
          secretPath: '/shared',
          environment: 'prod',
          secrets: [{ secretKey: 'VITE_API_URL', secretValue: 'https://api.example.test' }],
        },
      ],
    });
    expect(calls(requests)).toEqual(['GET /api/v4/secrets']);
    expect(Object.fromEntries(requests[0]?.query ?? [])).toEqual({
      projectId: project.id,
      environment: 'prod',
      secretPath: '/web',
      viewSecretValue: 'true',
      expandSecretReferences: 'true',
      recursive: 'false',
      includeImports: 'true',
    });

    const bare = clientWith(() => Response.json({ secrets: [] }));
    expect(
      await infisicalOperations['secrets.list'](bare.client, {
        projectId: project.id,
        environment: 'prod',
        includeImports: false,
      }),
    ).toEqual({ secrets: [], imports: [] });
    expect(bare.requests[0]?.query.get('secretPath')).toBe('/');
    expect(bare.requests[0]?.query.get('includeImports')).toBe('false');
  });

  it('sets secrets as an upsert, the way `infisical secrets set` does', async () => {
    const { requests, client } = clientWith(() => Response.json({ secrets: [] }));
    await infisicalOperations['secrets.set'](client, {
      projectId: project.id,
      environment: 'root',
      secretPath: '/api',
      secrets: [{ secretKey: 'NODE_ENV', secretValue: 'production' }],
    });
    expect(requests[0]).toMatchObject({
      method: 'PATCH',
      path: '/api/v4/secrets/batch',
      body: {
        projectId: project.id,
        environment: 'root',
        secretPath: '/api',
        mode: 'upsert',
        secrets: [{ secretKey: 'NODE_ENV', secretValue: 'production' }],
      },
    });
  });
});

describe('infisical errors', () => {
  it("keeps Infisical's message on a failed answer", async () => {
    const { client } = clientWith(() =>
      Response.json(
        { statusCode: 400, message: 'Folder already exists', error: 'Bad Request' },
        { status: 400 },
      ),
    );
    await expect(
      infisicalOperations['folders.create'](client, {
        projectId: project.id,
        environment: 'prod',
        name: 'api',
        path: '/',
      }),
    ).rejects.toMatchObject({
      code: 'provider_failed',
      detail: 'Folder already exists',
      providerStatus: 400,
    });
  });
});

describe('infisical services', () => {
  it('reuses a project by name and creates one with a slug otherwise', async () => {
    const found = clientWith(() => Response.json({ projects: [project] }));
    expect(await ensureInfisicalProject(found.client, { name: 'template' })).toEqual(project);
    expect(calls(found.requests)).toEqual(['GET /api/v1/projects']);

    const missing = clientWith((request) =>
      request.method === 'GET' ? Response.json({ projects: [] }) : Response.json({ project }),
    );
    await ensureInfisicalProject(missing.client, { name: 'app' });
    expect(missing.requests[1]?.body).toEqual({
      projectName: 'app',
      slug: infisicalProjectSlug('app'),
    });
    expect(infisicalProjectSlug('app')).toBe('app00');
  });

  it('renames dev to root once', async () => {
    const { requests, client } = clientWith((request) =>
      request.method === 'GET'
        ? Response.json({ project })
        : Response.json({
            environment: { id: project.environments[0]?.id, name: 'Root', slug: 'root' },
          }),
    );
    const renamed = await renameInfisicalEnvironment(client, {
      projectId: project.id,
      fromSlug: 'dev',
      name: 'Root',
      slug: 'root',
    });
    expect(renamed?.slug).toBe('root');
    expect(requests[1]).toMatchObject({
      method: 'PATCH',
      path: `/api/v1/projects/${project.id}/environments/${project.environments[0]?.id}`,
      body: { name: 'Root', slug: 'root' },
    });
  });

  it('creates a folder only when it is missing', async () => {
    const input = { projectId: project.id, environment: 'prod', name: 'api', path: '/' };
    const existing = clientWith(() => Response.json({ folders: [{ id: 'f', name: 'api' }] }));
    await ensureInfisicalFolder(existing.client, input);
    expect(calls(existing.requests)).toEqual(['GET /api/v2/folders']);
    expect(existing.requests[0]?.query.get('projectId')).toBe(project.id);

    const missing = clientWith((request) =>
      request.method === 'GET'
        ? Response.json({ folders: [] })
        : Response.json({ folder: { id: 'f', name: 'api' } }),
    );
    await ensureInfisicalFolder(missing.client, input);
    expect(missing.requests[1]?.path).toBe('/api/v2/folders');
    expect(missing.requests[1]?.body).toEqual({
      projectId: project.id,
      environment: 'prod',
      name: 'api',
      path: '/',
    });
  });

  it('creates an import only when the same source is not imported yet', async () => {
    const input = {
      projectId: project.id,
      environment: 'staging',
      path: '/admin',
      sourceEnvironment: 'staging',
      sourcePath: '/',
    };
    const imported = { id: 'i', importPath: '/', importEnv: { slug: 'staging' } };
    const existing = clientWith(() => Response.json({ secretImports: [imported] }));
    await ensureInfisicalSecretImport(existing.client, input);
    expect(existing.requests).toHaveLength(1);

    const missing = clientWith((request) =>
      request.method === 'GET'
        ? Response.json({ secretImports: [] })
        : Response.json({ secretImport: imported }),
    );
    await ensureInfisicalSecretImport(missing.client, input);
    expect(missing.requests[1]?.path).toBe('/api/v2/secret-imports');
    expect(missing.requests[1]?.body).toEqual({
      projectId: project.id,
      environment: 'staging',
      path: '/admin',
      import: { environment: 'staging', path: '/' },
    });
  });

  it('reuses a Railway connection by name', async () => {
    const input = {
      projectId: project.id,
      name: 'app-railway',
      method: 'team-token' as const,
      apiToken: 'rw',
    };
    const existing = clientWith(() =>
      Response.json({ appConnections: [{ id: 'c', name: 'app-railway' }] }),
    );
    expect(await ensureInfisicalRailwayConnection(existing.client, input)).toEqual({
      id: 'c',
      name: 'app-railway',
    });
    expect(existing.requests).toHaveLength(1);
  });
});

describe('Railway syncs', () => {
  const input = {
    projectId: 'source',
    connectionId: '00000000-0000-4000-8000-000000000001',
    name: 'app-prod-api-service-sync',
    environment: 'prod',
    secretPath: '/api',
    destinationConfig: {
      projectId: 'project',
      projectName: 'app',
      environmentId: 'environment',
      environmentName: 'production',
      serviceId: 'service',
      serviceName: 'api',
    },
  };
  const existing = {
    id: 'sync',
    name: input.name,
    environment: { slug: input.environment },
    folder: { path: input.secretPath },
    destinationConfig: { projectId: 'project', environmentId: 'environment', serviceId: 'service' },
  };

  it('a new Railway sync never deletes variables Infisical does not hold', async () => {
    const { requests, client } = clientWith((request) =>
      request.method === 'GET'
        ? Response.json({ secretSyncs: [] })
        : Response.json({ secretSync: { id: 'sync', name: input.name } }),
    );
    await ensureInfisicalRailwaySync(client, input);
    expect(requests[1]?.body).toMatchObject({
      syncOptions: { initialSyncBehavior: 'import-prioritize-source', disableSecretDeletion: true },
    });
  });

  it('an existing Railway sync is accepted only with deletion off', async () => {
    const safe = clientWith(() =>
      Response.json({
        secretSyncs: [{ ...existing, syncOptions: { disableSecretDeletion: true } }],
      }),
    );
    await ensureInfisicalRailwaySync(safe.client, input);
    expect(safe.requests).toHaveLength(1);

    const unsafe = clientWith(() => Response.json({ secretSyncs: [existing] }));
    await expect(ensureInfisicalRailwaySync(unsafe.client, input)).rejects.toMatchObject({
      code: 'conflict',
      detail: 'syncOptions.disableSecretDeletion',
    });
  });

  it('an existing Railway sync pointing elsewhere is refused with what differs', async () => {
    const { client } = clientWith(() =>
      Response.json({
        secretSyncs: [
          {
            ...existing,
            destinationConfig: { ...existing.destinationConfig, serviceId: 'other' },
            syncOptions: { disableSecretDeletion: true },
          },
        ],
      }),
    );
    await expect(ensureInfisicalRailwaySync(client, input)).rejects.toMatchObject({
      detail: 'destinationConfig.serviceId',
    });
  });
});

describe('Vercel syncs', () => {
  it("lists a sync's status, auto-sync flag and connection", async () => {
    const sync = {
      id: 'sync',
      name: 'app-prod-web',
      projectId: 'source',
      connectionId: '00000000-0000-4000-8000-000000000002',
      isAutoSyncEnabled: true,
      syncStatus: 'succeeded',
      lastSyncedAt: '2026-11-29T12:00:00.000Z',
      environment: { slug: 'prod' },
      folder: { path: '/web' },
      destinationConfig: { scope: 'project', app: 'prj_1', env: 'production', teamId: 'team' },
    };
    const { requests, client } = clientWith(() => Response.json({ secretSyncs: [sync] }));
    const [listed] = await infisicalOperations['vercelSyncs.list'](client, { projectId: 'source' });
    expect(listed).toMatchObject({
      connectionId: sync.connectionId,
      isAutoSyncEnabled: true,
      syncStatus: 'succeeded',
      lastSyncedAt: sync.lastSyncedAt,
      destinationConfig: { scope: 'project', app: 'prj_1' },
    });
    expect(calls(requests)).toEqual(['GET /api/v1/secret-syncs/vercel']);
  });

  it('a sync whose branch is only blank on one side has not drifted', async () => {
    const existing = {
      id: 'sync',
      name: 'app-prod-web',
      destinationConfig: { branch: '' },
      syncOptions: { disableSecretDeletion: true },
    };
    const { requests, client } = clientWith(() => Response.json({ secretSyncs: [existing] }));
    await ensureInfisicalVercelSync(client, {
      projectId: 'source',
      connectionId: '00000000-0000-4000-8000-000000000002',
      name: 'app-prod-web',
      environment: 'prod',
      secretPath: '/web',
      destinationConfig: { app: 'project', appName: 'app-web', env: 'production', teamId: 'team' },
    });
    expect(requests).toHaveLength(1);
  });

  const input = {
    projectId: 'source',
    connectionId: '00000000-0000-4000-8000-000000000002',
    name: 'app-prod-web',
    environment: 'prod',
    secretPath: '/web',
    destinationConfig: { app: 'project', appName: 'app-web', env: 'production', teamId: 'team' },
  };

  it('a new Vercel sync never deletes variables Infisical does not hold', async () => {
    const { requests, client } = clientWith((request) =>
      request.method === 'GET'
        ? Response.json({ secretSyncs: [] })
        : Response.json({ secretSync: { id: 'sync', name: input.name } }),
    );
    await ensureInfisicalVercelSync(client, input);
    expect(requests[1]?.body).toMatchObject({
      syncOptions: { initialSyncBehavior: 'overwrite-destination', disableSecretDeletion: true },
      destinationConfig: { scope: 'project', app: 'project', env: 'production', teamId: 'team' },
    });
  });

  it('an existing Vercel sync is accepted only with deletion off', async () => {
    const existing = { id: 'sync', name: input.name };
    const safe = clientWith(() =>
      Response.json({
        secretSyncs: [{ ...existing, syncOptions: { disableSecretDeletion: true } }],
      }),
    );
    await ensureInfisicalVercelSync(safe.client, input);

    const unsafe = clientWith(() => Response.json({ secretSyncs: [existing] }));
    await expect(ensureInfisicalVercelSync(unsafe.client, input)).rejects.toMatchObject({
      code: 'conflict',
    });
  });

  it('a drifted Vercel sync is replaced without first asking for a manual fix', async () => {
    const drifted = { id: 'sync', name: input.name, destinationConfig: { branch: 'old' } };
    const { requests, client } = clientWith((request) => {
      if (request.method === 'POST')
        return Response.json({ secretSync: { id: 'replacement', name: input.name } });
      if (request.method === 'DELETE') return Response.json({ secretSync: drifted });
      return Response.json({ secretSyncs: [drifted] });
    });
    await ensureInfisicalVercelSync(client, input);
    expect(requests.map((request) => request.method)).toEqual(['GET', 'DELETE', 'POST']);
  });
});

describe('fetchInfisicalCliToken', () => {
  let directory = '';
  afterEach(async () => {
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  it('reads the token a logged-in CLI prints', async () => {
    directory = await mkdtemp(join(tmpdir(), 'infisical-cli-'));
    const command = join(directory, 'infisical');
    await writeFile(command, '#!/bin/sh\necho "Token: synthetic.jwt.token"\n');
    await chmod(command, 0o755);
    expect(await fetchInfisicalCliToken({ command })).toBe('synthetic.jwt.token');
  });

  it('says the CLI is not installed when there is no such command', async () => {
    await expect(
      fetchInfisicalCliToken({ command: join(tmpdir(), 'no-such-infisical-cli') }),
    ).rejects.toMatchObject({ code: 'cli_not_installed' });
  });

  it('is an expired login when the CLI fails', async () => {
    directory = await mkdtemp(join(tmpdir(), 'infisical-cli-'));
    const command = join(directory, 'infisical');
    await writeFile(command, '#!/bin/sh\nexit 1\n');
    await chmod(command, 0o755);
    await expect(fetchInfisicalCliToken({ command })).rejects.toMatchObject({
      code: 'provider_authentication_expired',
    });
  });

  it('never lets a written secret value into an error', async () => {
    const { client } = clientWith(() =>
      Response.json({ message: 'secret value s3cr3t-value is invalid' }, { status: 400 }),
    );
    await expect(
      infisicalOperations['secrets.set'](client, {
        projectId: project.id,
        environment: 'root',
        secrets: [{ secretKey: 'API_KEY', secretValue: 's3cr3t-value' }],
      }),
    ).rejects.toMatchObject({ detail: 'secret value [redacted] is invalid' });
  });
});
