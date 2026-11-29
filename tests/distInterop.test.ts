import { beforeAll, describe, expect, it } from 'bun:test';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ApiClient } from '@inixiative/api-client';
import type { InfrastructureResourceServices, InfrastructureResourceSpec } from '../src/index.ts';
import type { planStaggeredWakes as PlanStaggeredWakes } from '../src/lifecycle/index.ts';

const ROOT = join(import.meta.dir, '..');
const DIST_DIR = join(ROOT, 'dist');
const requireFromRoot = createRequire(import.meta.url);

type ApiClientModule = { readonly ApiError: new (code: string) => Error };
type ServicesModule = Readonly<Record<string, unknown>>;
type LifecycleModule = { readonly planStaggeredWakes: typeof PlanStaggeredWakes };
type Provision = InfrastructureResourceServices<
  {
    readonly spec: InfrastructureResourceSpec;
    readonly appName: string;
    readonly workspaceId: string;
  },
  never
>['provisionInfrastructureResource'];

const importDistEsm = async <T>(relPath: string): Promise<T> =>
  (await import(pathToFileURL(join(DIST_DIR, relPath)).href)) as T;
const requireDistCjs = <T>(relPath: string): T => requireFromRoot(join(DIST_DIR, relPath)) as T;

const rejection = async (run: () => Promise<unknown>): Promise<unknown> =>
  run().then(
    () => {
      throw new Error('Expected promise to reject');
    },
    (error: unknown) => error,
  );

const thrown = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('Expected function to throw');
};

const provisionOf = (module: ServicesModule, name: string): Provision => {
  const services = module[name] as { provisionInfrastructureResource?: Provision } | undefined;
  if (!services?.provisionInfrastructureResource) throw new Error(`Missing export: ${name}`);
  return services.provisionInfrastructureResource;
};

// why: a send that is never reached proves each refusal happens before any request.
const client: ApiClient = {
  baseUrl: 'https://never.test/',
  send: () => Promise.reject(new Error('no request expected')),
};
const spec: InfrastructureResourceSpec = {
  name: 'interop-test',
  image: 'alpine:latest',
  memoryMb: 512,
  vcpus: 1,
  egressAllowlist: ['api.example.com'],
};

const subpathErrors = async (load: <T>(relPath: string) => Promise<T> | T, ext: 'js' | 'cjs') => {
  const provisions = [
    ['railway', 'railwayInfrastructureResourceServices'],
    ['render', 'renderInfrastructureResourceServices'],
    ['fly', 'flyInfrastructureResourceServices'],
    ['firecracker', 'firecrackerInfrastructureResourceServices'],
  ] as const;
  const errors: unknown[] = [];
  for (const [subpath, name] of provisions) {
    const provision = provisionOf(await load<ServicesModule>(`${subpath}/index.${ext}`), name);
    errors.push(
      await rejection(() => provision(client, { spec, appName: 'app', workspaceId: 'tea-1' })),
    );
  }
  const root = await load<ServicesModule>(`index.${ext}`);
  errors.push(
    await rejection(() =>
      provisionOf(root, 'flyInfrastructureResourceServices')(client, {
        spec,
        appName: 'app',
        workspaceId: 'tea-1',
      }),
    ),
  );
  return errors;
};

const REQUIRED_DIST_ENTRIES = [
  'index',
  'railway/index',
  'render/index',
  'fly/index',
  'firecracker/index',
  'lifecycle/index',
].flatMap((entry) => [`${entry}.js`, `${entry}.cjs`]);

// why: api-client stays external, so an error from any built subpath is the class consumers import.
describe('dist subpaths throw the consumer’s own ApiError', () => {
  beforeAll(() => {
    const result = Bun.spawnSync(['bun', 'run', 'build'], {
      cwd: ROOT,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    if (result.exitCode !== 0)
      throw new Error(`bun run build failed (exit ${result.exitCode}):\n${result.stderr}`);
    const missing = REQUIRED_DIST_ENTRIES.filter((entry) => !existsSync(join(DIST_DIR, entry)));
    if (missing.length > 0) throw new Error(`build left out ${missing.join(', ')}`);
  }, 60_000);

  it('throws api-client’s ESM ApiError from every built ESM subpath', async () => {
    const { ApiError } = await import('@inixiative/api-client');
    for (const error of await subpathErrors(importDistEsm, 'js')) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ code: 'invalid_request' });
    }
  });

  it('throws api-client’s CJS ApiError from every built CJS subpath', async () => {
    const { ApiError } = requireFromRoot('@inixiative/api-client') as ApiClientModule;
    for (const error of await subpathErrors(requireDistCjs, 'cjs')) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ code: 'invalid_request' });
    }
  });

  it('throws RangeError from the built lifecycle subpath in both formats', async () => {
    const plan = (lifecycle: LifecycleModule) =>
      thrown(() =>
        lifecycle.planStaggeredWakes([{ infrastructureResourceId: '', requestedAtMs: 0 }], 0, {
          maxConcurrentWakes: 1,
          minSpacingMs: 0,
        }),
      );
    expect(plan(await importDistEsm<LifecycleModule>('lifecycle/index.js'))).toBeInstanceOf(
      RangeError,
    );
    expect(plan(requireDistCjs<LifecycleModule>('lifecycle/index.cjs'))).toBeInstanceOf(RangeError);
  });
});
