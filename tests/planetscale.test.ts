import { describe, expect, it } from 'bun:test';
import {
  createPlanetScaleRoleWhenBranchReady,
  ensurePlanetScaleBranch,
  ensurePlanetScaleDatabase,
  fetchPlanetScaleEnabledRegions,
  makePlanetScaleClient,
  planetscaleOperations,
  planetscaleRoleConnectionUrl,
  renamePlanetScaleBranch,
  waitForPlanetScaleBranchReady,
} from '../src/planetscale/index.ts';
import { stubSend } from './stubSend.ts';

const stagingBranch = {
  id: 'xxgulnedgfkc',
  name: 'staging',
  state: 'ready',
  ready: true,
  production: false,
  parent_branch: 'prod',
  region: { slug: 'us-east' },
  created_at: '2026-03-30T10:57:38.862Z',
  updated_at: '2026-03-30T14:46:58.519Z',
};

const database = {
  id: 'db_1',
  name: 'template',
  state: 'ready',
  kind: 'postgresql',
  region: { slug: 'us-east', display_name: 'AWS us-east-1' },
  created_at: '2026-03-30T10:55:54.227Z',
  updated_at: '2026-03-30T10:59:50.889Z',
};

describe('planetscale client', () => {
  it('sends a service token as `<id>:<token>`', async () => {
    const { requests, send } = stubSend(() => Response.json(stagingBranch));
    const client = makePlanetScaleClient(async () => 'secret', {
      serviceTokenId: 'token-id',
      send,
    });
    await planetscaleOperations['branches.read'](client, {
      organization: 'inixiative',
      database: 'template',
      branch: 'staging',
    });
    expect(requests[0]?.headers.get('Authorization')).toBe('token-id:secret');
    expect(requests[0]?.path).toBe(
      '/v1/organizations/inixiative/databases/template/branches/staging',
    );
  });

  it('sends a CLI login as a bearer token', async () => {
    const { requests, send } = stubSend(() => Response.json({ data: [{ name: 'inixiative' }] }));
    const client = makePlanetScaleClient(async () => 'login', { send });
    expect(await planetscaleOperations['organizations.list'](client, {})).toEqual({
      data: [{ name: 'inixiative' }],
    });
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer login');
  });
});

describe('planetscale operations', () => {
  const client = (answer: Parameters<typeof stubSend>[0]) => {
    const stub = stubSend(answer);
    return { ...stub, client: makePlanetScaleClient(async () => 't', { send: stub.send }) };
  };

  it('lists every enabled region, walking the pages', async () => {
    const region = (slug: string, enabled = true) => ({ slug, display_name: slug, enabled });
    const { requests, client: api } = client((request) =>
      request.query.get('page') === '1'
        ? Response.json({
            data: [
              region('us-east'),
              region('eu-west', false),
              ...Array.from({ length: 23 }, (_, index) => region(`r${index}`, false)),
            ],
            next_page: 2,
          })
        : Response.json({ data: [region('ap-south')], next_page: null }),
    );
    const regions = await fetchPlanetScaleEnabledRegions(api, { organization: 'inixiative' });
    expect(regions.map((each) => each.slug)).toEqual(['us-east', 'ap-south']);
    expect(requests.map((request) => request.query.toString())).toEqual([
      'page=1&per_page=25',
      'page=2&per_page=25',
    ]);
  });

  it('stops walking at next_page null, even on a full last page', async () => {
    const full = Array.from({ length: 25 }, (_, index) => ({
      slug: `r${index}`,
      display_name: `r${index}`,
      enabled: true,
    }));
    const { requests, client: api } = client(() => Response.json({ data: full, next_page: null }));
    const regions = await fetchPlanetScaleEnabledRegions(api, { organization: 'inixiative' });
    expect(regions).toHaveLength(25);
    expect(requests).toHaveLength(1);
  });

  it('reads a missing branch or database as null, with or without a body', async () => {
    const { client: api } = client((request) =>
      request.path.endsWith('/branches/gone')
        ? new Response(null, { status: 404 })
        : Response.json({ code: 'not_found', message: 'Not Found' }, { status: 404 }),
    );
    expect(
      await planetscaleOperations['branches.read'](api, {
        organization: 'inixiative',
        database: 'template',
        branch: 'gone',
      }),
    ).toBeNull();
    expect(
      await planetscaleOperations['databases.read'](api, {
        organization: 'inixiative',
        database: 'gone',
      }),
    ).toBeNull();
  });

  it('creates a branch from its parent', async () => {
    const { requests, client: api } = client(() => Response.json(stagingBranch));
    await planetscaleOperations['branches.create'](api, {
      organization: 'inixiative',
      database: 'template',
      name: 'staging',
      parentBranch: 'prod',
    });
    expect(requests[0]?.body).toEqual({ name: 'staging', parent_branch: 'prod' });
  });

  it('promotes and deletes branches', async () => {
    const { requests, client: api } = client((request) =>
      request.method === 'DELETE'
        ? new Response(null, { status: 204 })
        : Response.json(stagingBranch),
    );
    const branch = { organization: 'inixiative', database: 'template', branch: 'staging' };
    await planetscaleOperations['branches.promote'](api, branch);
    await planetscaleOperations['branches.delete'](api, branch);
    expect(requests.map((request) => `${request.method} ${request.path}`)).toEqual([
      'POST /v1/organizations/inixiative/databases/template/branches/staging/promote',
      'DELETE /v1/organizations/inixiative/databases/template/branches/staging',
    ]);
  });

  it('creates a Postgres role inheriting postgres and builds its connection URL', async () => {
    const { requests, client: api } = client(() =>
      Response.json({
        id: 'role_1',
        name: 'app-production-init',
        username: 'app-production-init.xxgulnedgfkc',
        password: 'pscale_pw_synthetic',
        access_host_url: 'aws.connect.psdb.cloud',
        database_name: 'template',
      }),
    );
    const role = await planetscaleOperations['roles.create'](api, {
      organization: 'inixiative',
      database: 'template',
      branch: 'prod',
      name: 'app-production-init',
    });
    expect(requests[0]?.body).toEqual({
      name: 'app-production-init',
      inherited_roles: ['postgres'],
    });
    expect(planetscaleRoleConnectionUrl(role)).toBe(
      'postgresql://app-production-init.xxgulnedgfkc:pscale_pw_synthetic@aws.connect.psdb.cloud:5432/postgres',
    );
  });

  it('names a branch that is still starting with its own code', async () => {
    const { client: api } = client(() =>
      Response.json(
        { code: 'unprocessable', message: 'Cluster is not ready yet' },
        { status: 422 },
      ),
    );
    await expect(
      planetscaleOperations['branches.update'](api, {
        organization: 'inixiative',
        database: 'template',
        branch: 'main',
        newName: 'prod',
      }),
    ).rejects.toMatchObject({
      code: 'provider_temporarily_unavailable',
      detail: 'Cluster is not ready yet',
      providerStatus: 422,
    });
  });

  it("keeps PlanetScale's message on any other failure", async () => {
    const { client: api } = client(() =>
      Response.json({ code: 'forbidden', message: 'missing access' }, { status: 403 }),
    );
    await expect(
      planetscaleOperations['databases.list'](api, { organization: 'inixiative' }),
    ).rejects.toMatchObject({ code: 'provider_access_denied', detail: 'missing access' });
  });

  it('creates a service token', async () => {
    const { requests, client: api } = client(() =>
      Response.json({ id: 'st_1', token: 'synthetic' }),
    );
    expect(
      await planetscaleOperations['serviceTokens.create'](api, { organization: 'inixiative' }),
    ).toEqual({ id: 'st_1', token: 'synthetic' });
    expect(requests[0]?.path).toBe('/v1/organizations/inixiative/service-tokens');
  });
});

describe('planetscale services', () => {
  const api = (answer: Parameters<typeof stubSend>[0]) => {
    const stub = stubSend(answer);
    return { ...stub, client: makePlanetScaleClient(async () => 't', { send: stub.send }) };
  };
  const calls = (requests: { method: string; path: string }[]) =>
    requests.map(
      (request) =>
        `${request.method} ${request.path.replace('/v1/organizations/inixiative/databases/template', '')}`,
    );

  it('reads a database that exists and creates one that does not', async () => {
    const input = {
      organization: 'inixiative',
      name: 'template',
      region: 'us-east',
      clusterSize: 'PS-5',
      kind: 'postgresql' as const,
      replicas: 0,
    };
    const found = api(() => Response.json(database));
    await ensurePlanetScaleDatabase(found.client, input);
    expect(found.requests.map((request) => request.method)).toEqual(['GET']);

    const missing = api((request) =>
      request.method === 'GET'
        ? Response.json({ code: 'not_found', message: 'Not Found' }, { status: 404 })
        : Response.json(database),
    );
    await ensurePlanetScaleDatabase(missing.client, input);
    expect(missing.requests[1]?.body).toEqual({
      name: 'template',
      region: 'us-east',
      cluster_size: 'PS-5',
      kind: 'postgresql',
      replicas: 0,
    });
  });

  it('waits until a branch is ready', async () => {
    let reads = 0;
    const { client } = api(() => {
      reads += 1;
      return Response.json({ ...stagingBranch, ready: reads >= 3 });
    });
    const branch = await waitForPlanetScaleBranchReady(
      client,
      { organization: 'inixiative', database: 'template', branch: 'staging' },
      { intervalMs: 1 },
    );
    expect(branch.ready).toBe(true);
    expect(reads).toBe(3);
  });

  it('keeps waiting while a just-created branch still answers 404', async () => {
    let reads = 0;
    const { client } = api(() => {
      reads += 1;
      if (reads < 3) return Response.json({ error: 'not found' }, { status: 404 });
      return Response.json({ ...stagingBranch, ready: true });
    });
    const branch = await waitForPlanetScaleBranchReady(
      client,
      { organization: 'inixiative', database: 'template', branch: 'staging' },
      { intervalMs: 1 },
    );
    expect(branch.ready).toBe(true);
    expect(reads).toBe(3);
  });

  it('answers not found when the branch never appears', async () => {
    const { client } = api(() => Response.json({ error: 'not found' }, { status: 404 }));
    await expect(
      waitForPlanetScaleBranchReady(
        client,
        { organization: 'inixiative', database: 'template', branch: 'staging' },
        { intervalMs: 5, waitMs: 1 },
      ),
    ).rejects.toMatchObject({ code: 'provider_not_found' });
  });

  it('gives up waiting after the wait it was given', async () => {
    const { client } = api(() => Response.json({ ...stagingBranch, ready: false }));
    await expect(
      waitForPlanetScaleBranchReady(
        client,
        { organization: 'inixiative', database: 'template', branch: 'staging' },
        { intervalMs: 5, waitMs: 1 },
      ),
    ).rejects.toMatchObject({ code: 'provider_temporarily_unavailable' });
  });

  it('renames a branch once it is ready, and not again when the new name already exists', async () => {
    const input = {
      organization: 'inixiative',
      database: 'template',
      branch: 'main',
      newName: 'prod',
    };
    const renamed = api((request) => {
      if (request.path.endsWith('/branches/prod'))
        return Response.json({ error: 'not found' }, { status: 404 });
      return Response.json({ ...stagingBranch, name: 'main' });
    });
    await renamePlanetScaleBranch(renamed.client, input, { intervalMs: 1 });
    expect(calls(renamed.requests)).toEqual([
      'GET /branches/prod',
      'GET /branches/main',
      'PATCH /branches/main',
    ]);
    expect(renamed.requests[2]?.body).toEqual({ new_name: 'prod' });

    const already = api(() => Response.json({ ...stagingBranch, name: 'prod' }));
    await renamePlanetScaleBranch(already.client, input);
    expect(already.requests.map((request) => request.method)).toEqual(['GET']);
  });

  it('creates a branch after its parent is ready', async () => {
    const { requests, client } = api((request) =>
      request.path.endsWith('/branches/staging') && request.method === 'GET'
        ? Response.json({ error: 'not found' }, { status: 404 })
        : Response.json(stagingBranch),
    );
    await ensurePlanetScaleBranch(
      client,
      { organization: 'inixiative', database: 'template', name: 'staging', parentBranch: 'prod' },
      { intervalMs: 1 },
    );
    expect(calls(requests)).toEqual([
      'GET /branches/staging',
      'GET /branches/prod',
      'POST /branches',
    ]);
  });

  it('creates a role after its branch is ready', async () => {
    const { requests, client } = api((request) =>
      request.method === 'GET'
        ? Response.json(stagingBranch)
        : Response.json({ id: 'r', name: 'n', username: 'u', password: 'p', access_host_url: 'h' }),
    );
    await createPlanetScaleRoleWhenBranchReady(
      client,
      { organization: 'inixiative', database: 'template', branch: 'staging', name: 'n' },
      { intervalMs: 1 },
    );
    expect(calls(requests)).toEqual(['GET /branches/staging', 'POST /branches/staging/roles']);
    expect(requests[1]?.body).toEqual({ name: 'n', inherited_roles: ['postgres'] });
  });
});
