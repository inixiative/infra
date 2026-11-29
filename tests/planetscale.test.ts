import { describe, expect, it } from 'bun:test';
import {
  ensurePlanetScaleDatabase,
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
    const client = makePlanetScaleClient({ serviceTokenId: 'token-id', token: 'secret', send });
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
    const client = makePlanetScaleClient({ tokenSource: async () => 'login', send });
    expect(await planetscaleOperations['organizations.list'](client, {})).toEqual([
      { name: 'inixiative' },
    ]);
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer login');
  });
});

describe('planetscale operations', () => {
  const client = (answer: Parameters<typeof stubSend>[0]) => {
    const stub = stubSend(answer);
    return { ...stub, client: makePlanetScaleClient({ token: 't', send: stub.send }) };
  };

  it('lists regions for an organization', async () => {
    const { requests, client: api } = client(() =>
      Response.json({ data: [{ slug: 'us-east', display_name: 'AWS us-east-1', enabled: true }] }),
    );
    const regions = await planetscaleOperations['regions.list'](api, {
      organization: 'inixiative',
    });
    expect(regions[0]?.slug).toBe('us-east');
    expect(requests[0]?.path).toBe('/v1/organizations/inixiative/regions');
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
        database_name: 'postgres',
      }),
    );
    const role = await planetscaleOperations['roles.create'](api, {
      organization: 'inixiative',
      database: 'template',
      branch: 'prod',
      name: 'app-production-init',
      inheritedRoles: ['postgres'],
    });
    expect(requests[0]?.body).toEqual({
      name: 'app-production-init',
      inherited_roles: ['postgres'],
    });
    expect(planetscaleRoleConnectionUrl(role)).toBe(
      'postgresql://app-production-init.xxgulnedgfkc:pscale_pw_synthetic@aws.connect.psdb.cloud:5432/postgres',
    );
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
  it('reads a database that exists and creates one that does not', async () => {
    const found = stubSend(() => Response.json(database));
    const input = {
      organization: 'inixiative',
      name: 'template',
      region: 'us-east',
      clusterSize: 'PS-5',
      kind: 'postgresql' as const,
      replicas: 0,
    };
    await ensurePlanetScaleDatabase(makePlanetScaleClient({ token: 't', send: found.send }), input);
    expect(found.requests.map((request) => request.method)).toEqual(['GET']);

    const missing = stubSend((request) =>
      request.method === 'GET' ? new Response(null, { status: 404 }) : Response.json(database),
    );
    await ensurePlanetScaleDatabase(
      makePlanetScaleClient({ token: 't', send: missing.send }),
      input,
    );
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
    const { send } = stubSend(() => {
      reads += 1;
      return Response.json({ ...stagingBranch, ready: reads >= 3 });
    });
    const branch = await waitForPlanetScaleBranchReady(
      makePlanetScaleClient({ token: 't', send }),
      { organization: 'inixiative', database: 'template', branch: 'staging' },
      { intervalMs: 1 },
    );
    expect(branch.ready).toBe(true);
    expect(reads).toBe(3);
  });

  it('gives up waiting after the wait it was given', async () => {
    const { send } = stubSend(() => Response.json({ ...stagingBranch, ready: false }));
    await expect(
      waitForPlanetScaleBranchReady(
        makePlanetScaleClient({ token: 't', send }),
        { organization: 'inixiative', database: 'template', branch: 'staging' },
        { intervalMs: 5, waitMs: 1 },
      ),
    ).rejects.toMatchObject({ code: 'provider_timed_out' });
  });

  it('renames a branch once, and not again when the new name already exists', async () => {
    const renamed = stubSend((request) =>
      request.method === 'GET'
        ? new Response(null, { status: 404 })
        : Response.json({ ...stagingBranch, name: 'prod' }),
    );
    const input = {
      organization: 'inixiative',
      database: 'template',
      branch: 'main',
      newName: 'prod',
    };
    await renamePlanetScaleBranch(makePlanetScaleClient({ token: 't', send: renamed.send }), input);
    expect(renamed.requests.map((request) => `${request.method} ${request.path}`)).toEqual([
      'GET /v1/organizations/inixiative/databases/template/branches/prod',
      'PATCH /v1/organizations/inixiative/databases/template/branches/main',
    ]);
    expect(renamed.requests[1]?.body).toEqual({ new_name: 'prod' });

    const already = stubSend(() => Response.json({ ...stagingBranch, name: 'prod' }));
    await renamePlanetScaleBranch(makePlanetScaleClient({ token: 't', send: already.send }), input);
    expect(already.requests.map((request) => request.method)).toEqual(['GET']);
  });
});
