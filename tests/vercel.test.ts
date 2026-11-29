import { afterEach, describe, expect, it } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '@inixiative/api-client';
import {
  ensureVercelProject,
  fetchVercelCliToken,
  makeVercelClient,
  vercelOperations,
} from '../src/vercel/index.ts';
import { stubSend } from './stubSend.ts';

const project = { id: 'prj_1', name: 'app-web', framework: null };

describe('vercel operations', () => {
  it('lists teams with the bearer token', async () => {
    const { requests, send } = stubSend(() =>
      Response.json({
        teams: [{ id: 'team_VfGT4zKDWwDO4tvmh2grYECc', name: 'inixiative', slug: 'inixiative' }],
        pagination: {},
      }),
    );
    const client = makeVercelClient({ token: 'vercel-token', send });
    const teams = await vercelOperations['teams.list'](client, {});
    expect(teams).toEqual([
      { id: 'team_VfGT4zKDWwDO4tvmh2grYECc', name: 'inixiative', slug: 'inixiative' },
    ]);
    expect(requests[0]?.path).toBe('/v2/teams');
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer vercel-token');
  });

  it('scopes a project read to the team', async () => {
    const { requests, send } = stubSend(() => Response.json(project));
    const client = makeVercelClient({ tokenSource: async () => 'from-source', send });
    expect(
      await vercelOperations['projects.read'](client, { idOrName: 'app-web', teamId: 'team' }),
    ).toEqual(project);
    expect(requests[0]?.path).toBe('/v9/projects/app-web');
    expect(requests[0]?.query.get('teamId')).toBe('team');
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer from-source');
  });

  it('connects a GitHub repository to a project', async () => {
    const { requests, send } = stubSend(() => Response.json(project));
    const client = makeVercelClient({ token: 't', send });
    await vercelOperations['projects.link'](client, {
      idOrName: 'prj_1',
      teamId: 'team',
      type: 'github',
      repo: 'inixiative/app',
    });
    expect(requests[0]).toMatchObject({
      method: 'POST',
      path: '/v9/projects/prj_1/link',
      body: { type: 'github', repo: 'inixiative/app' },
    });
  });

  it('upserts an environment variable when asked', async () => {
    const { requests, send } = stubSend(() => new Response(null, { status: 201 }));
    const client = makeVercelClient({ token: 't', send });
    await vercelOperations['envVars.create'](client, {
      idOrName: 'prj_1',
      upsert: true,
      key: 'API_URL',
      value: 'https://api.example.test',
      type: 'encrypted',
      target: ['production'],
    });
    expect(requests[0]?.path).toBe('/v10/projects/prj_1/env');
    expect(requests[0]?.query.get('upsert')).toBe('true');
    expect(requests[0]?.body).toEqual({
      key: 'API_URL',
      value: 'https://api.example.test',
      type: 'encrypted',
      target: ['production'],
    });
  });

  it('deploys a Git ref and answers the deployment id and url', async () => {
    const { requests, send } = stubSend(() =>
      Response.json({ id: 'dpl_1', url: 'app.vercel.app' }),
    );
    const client = makeVercelClient({ token: 't', send });
    const deployment = await vercelOperations['deployments.create'](client, {
      name: 'app-web',
      project: 'prj_1',
      target: 'production',
      gitSource: { type: 'github', org: 'inixiative', repo: 'app', ref: 'main' },
    });
    expect(deployment).toEqual({ deploymentId: 'dpl_1', url: 'app.vercel.app' });
    expect(requests[0]?.path).toBe('/v13/deployments');
  });

  it('refuses bad input before sending', async () => {
    const { requests, send } = stubSend(() => Response.json(project));
    const client = makeVercelClient({ token: 't', send });
    await expect(
      vercelOperations['projects.link'](client, {
        idOrName: 'p',
        type: 'github',
        repo: 'no-owner',
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    expect(requests).toHaveLength(0);
  });
});

describe('ensureVercelProject', () => {
  it('returns the project it finds', async () => {
    const { requests, send } = stubSend(() => Response.json(project));
    const client = makeVercelClient({ token: 't', send });
    expect(await ensureVercelProject(client, { name: 'app-web', teamId: 'team' })).toEqual(project);
    expect(requests.map((request) => request.method)).toEqual(['GET']);
  });

  it('creates the project when it is missing', async () => {
    const { requests, send } = stubSend((request) =>
      request.method === 'GET' ? new Response(null, { status: 404 }) : Response.json(project),
    );
    const client = makeVercelClient({ token: 't', send });
    expect(await ensureVercelProject(client, { name: 'app-web', teamId: 'team' })).toEqual(project);
    expect(requests.map((request) => `${request.method} ${request.path}`)).toEqual([
      'GET /v9/projects/app-web',
      'POST /v11/projects',
    ]);
    expect(requests[1]?.body).toEqual({ name: 'app-web' });
  });

  it('does not create on any other failure', async () => {
    const { requests, send } = stubSend(() => new Response(null, { status: 500 }));
    const client = makeVercelClient({ token: 't', send });
    await expect(ensureVercelProject(client, { name: 'app-web' })).rejects.toBeInstanceOf(ApiError);
    expect(requests).toHaveLength(1);
  });
});

describe('fetchVercelCliToken', () => {
  let directory = '';
  afterEach(async () => {
    if (directory) await rm(directory, { recursive: true, force: true });
  });

  it('reads the token a logged-in CLI stored', async () => {
    directory = await mkdtemp(join(tmpdir(), 'vercel-cli-'));
    await writeFile(join(directory, 'auth.json'), JSON.stringify({ token: 'cli' }));
    expect(await fetchVercelCliToken({ globalConfigDirectory: directory })).toBe('cli');
  });

  it('is an expired login when the CLI has none', async () => {
    directory = await mkdtemp(join(tmpdir(), 'vercel-cli-'));
    await expect(fetchVercelCliToken({ globalConfigDirectory: directory })).rejects.toMatchObject({
      code: 'provider_authentication_expired',
    });
  });
});
