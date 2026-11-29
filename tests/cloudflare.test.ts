import { describe, expect, it } from 'bun:test';
import {
  CLOUDFLARE_API_URL,
  cloudflareOperations,
  ensureCloudflarePagesProject,
} from '../src/cloudflare/index.ts';
import { makeBearerClient } from '../src/core/makeBearerClient.ts';
import { stubSend } from './stubSend.ts';

const project = {
  id: 'pg_1',
  name: 'app-superadmin',
  subdomain: 'app-superadmin.pages.dev',
  domains: [],
};
const envelope = (result: unknown) =>
  Response.json({ success: true, result, errors: [], messages: [] });

const createInput = {
  accountId: 'acct',
  projectName: 'app-superadmin',
  githubOwner: 'inixiative',
  githubRepo: 'app',
  productionBranch: 'main',
  rootDir: 'apps/superadmin',
  buildCommand: 'bun run --cwd apps/superadmin build',
  destinationDir: 'apps/superadmin/dist',
};

describe('cloudflare operations', () => {
  it('unwraps the result envelope', async () => {
    const { requests, send } = stubSend(() => envelope([{ id: 'acct', name: 'Inixiative' }]));
    const client = makeBearerClient({ baseUrl: CLOUDFLARE_API_URL, token: async () => 'cf', send });
    expect(await cloudflareOperations['accounts.list'](client, {})).toEqual([
      { id: 'acct', name: 'Inixiative' },
    ]);
    expect(requests[0]?.path).toBe('/client/v4/accounts');
    expect(requests[0]?.query.get('per_page')).toBe('50');
    expect(requests[0]?.headers.get('Authorization')).toBe('Bearer cf');
  });

  it('turns an unsuccessful envelope into an ApiError carrying what Cloudflare said', async () => {
    const { send } = stubSend(() =>
      Response.json({
        success: false,
        result: null,
        errors: [{ code: 1000, message: 'Invalid API Token' }],
      }),
    );
    const client = makeBearerClient({ baseUrl: CLOUDFLARE_API_URL, token: async () => 'cf', send });
    await expect(cloudflareOperations['tokens.verify'](client, {})).rejects.toMatchObject({
      code: 'provider_failed',
      detail: 'Invalid API Token',
    });
  });

  it('sets deployment environment variables per environment', async () => {
    const { requests, send } = stubSend(() => envelope(project));
    const client = makeBearerClient({ baseUrl: CLOUDFLARE_API_URL, token: async () => 'cf', send });
    await cloudflareOperations['pagesProjects.update'](client, {
      accountId: 'acct',
      projectName: 'app-superadmin',
      deploymentEnvVars: {
        preview: { VITE_API_URL: { value: 'https://x.test', type: 'plain_text' } },
      },
    });
    expect(requests[0]).toMatchObject({
      method: 'PATCH',
      path: '/client/v4/accounts/acct/pages/projects/app-superadmin',
      body: {
        deployment_configs: {
          preview: { env_vars: { VITE_API_URL: { value: 'https://x.test', type: 'plain_text' } } },
        },
      },
    });
  });
});

describe('pagesProjects.read', () => {
  it('reads a missing project as null, even with no body', async () => {
    const { send } = stubSend(() => new Response(null, { status: 404 }));
    expect(
      await cloudflareOperations['pagesProjects.read'](
        makeBearerClient({ baseUrl: CLOUDFLARE_API_URL, token: async () => 'cf', send }),
        {
          accountId: 'acct',
          projectName: 'gone',
        },
      ),
    ).toBeNull();
  });
});

describe('ensureCloudflarePagesProject', () => {
  it('returns the project it finds', async () => {
    const { requests, send } = stubSend(() => envelope(project));
    await ensureCloudflarePagesProject(
      makeBearerClient({ baseUrl: CLOUDFLARE_API_URL, token: async () => 'cf', send }),
      createInput,
    );
    expect(requests.map((request) => request.method)).toEqual(['GET']);
  });

  it('creates the project from GitHub when it is missing', async () => {
    const { requests, send } = stubSend((request) =>
      request.method === 'GET'
        ? Response.json({ error: 'not found' }, { status: 404 })
        : envelope(project),
    );
    expect(
      await ensureCloudflarePagesProject(
        makeBearerClient({ baseUrl: CLOUDFLARE_API_URL, token: async () => 'cf', send }),
        createInput,
      ),
    ).toEqual(project);
    expect(requests[1]).toMatchObject({
      method: 'POST',
      path: '/client/v4/accounts/acct/pages/projects',
      body: {
        name: 'app-superadmin',
        production_branch: 'main',
        source: { type: 'github', config: { owner: 'inixiative', repo_name: 'app' } },
        build_config: { root_dir: 'apps/superadmin', destination_dir: 'apps/superadmin/dist' },
      },
    });
  });
});
