# `@inixiative/infra`

Standalone MIT infrastructure and hosting drivers plus infrastructure resource lifecycle, wind-down, staggered wake, and monthly cost projection — pure TypeScript over standard Web `fetch` and `node:http` APIs, with provider calls built on `@inixiative/api-client`.

## What lives here

- **Core contracts (`src/core/`)**: `sendInfraRequest` (with `redirect: 'error'`, redacted error excerpts, and `node:http` Unix-socket fallback), `InfraError` (`retryable` + `unreachable`), `INFRA_PROVIDERS` capability registry (`railway`, `render`, `fly`, `firecracker`, plus planned descriptors for `aws`, `gcp`, `azure`), `InfrastructureResourceDriver`, and `ArchiveHostingDriver`.
- **Railway (`src/railway/`)**: `sendRailwayGraphql`, paginated project/service/volume/domain/GitHub/bucket/deploy GraphQL helpers, `railwayArchiveDriver`, and `railwayInfrastructureResourceDriver`.
- **Render (`src/render/`)**: `sendRenderRequest`, `fetchRenderOwners`, shared plan-tier table (`starter` through `pro_ultra`), `renderArchiveDriver`, and `renderInfrastructureResourceDriver`.
- **Fly.io Machines (`src/fly/`)**: `sendFlyRequest` and `flyInfrastructureResourceDriver` (Firecracker microVMs with explicit `<= 2048 MB` suspend cap enforcement, suspend/wake wait polling, HTTP health checks, and reconciled event-timeline usage).
- **Firecracker (`src/firecracker/`)**: `sendFirecrackerRequest` and `firecrackerInfrastructureResourceDriver` over Unix domain socket or HTTP control plane (boot config, `track_dirty_pages` snapshot create/load, pause/resume, state-checked destroy).
- **Lifecycle engine (`src/lifecycle/`)**: deterministic zero-I/O state evaluation for generic profiles (`warm-interactive`, `warm-pool`, `batch-worker`, `ephemeral-session`, `always-on`), thundering-herd prevention (`planStaggeredWakes`), and raw COGS + managed-markup projection (`projectHostingMonthlyCost`).

- **Provider operations (`src/vercel/`, `src/planetscale/`, `src/cloudflare/`, `src/infisical/`, `src/resend/`)**: every Vercel, PlanetScale, Cloudflare (Pages), Infisical (including its Railway and Vercel connections and syncs) and Resend call is one `@inixiative/api-client` operation in that provider's `<provider>Operations` registry, called `(client, input, options?)` from any server. `make<Provider>Client(tokenSource, { send?, baseUrl? })` builds a plain `ApiClient`; `fetchVercelCliToken`, `fetchPlanetScaleCliToken` and `fetchInfisicalCliToken` read a logged-in CLI's credential as a token source. Ensure-style compositions (find or create a project, ensure a sync) are services in `src/<provider>/services/`. Failures are `ApiError`, with the provider's own message in `detail`. These take `zod` as a peer dependency.

```ts
import { ensureVercelProject, makeVercelClient, vercelOperations } from '@inixiative/infra/vercel';

const vercel = makeVercelClient(async () => process.env.VERCEL_TOKEN ?? '');
const project = await ensureVercelProject(vercel, { name: 'app-web', teamId });
await vercelOperations['projects.link'](vercel, { idOrName: project.id, teamId, type: 'github', repo: 'org/app' });
```

## Naming & vocabulary

Every exported symbol across every entry point is cataloged in [docs/VERBS.md](docs/VERBS.md) and enforced by `tests/verbs.test.ts`.
- `fetch*` for I/O reads; noun phrases for pure in-memory lookups (no `get*`).
- `send*` for low-level HTTP/GraphQL/socket calls.
- Error codes are `snake_case`; functions and methods are `camelCase`.

## Development

```bash
bun run typecheck
bun run lint
bun test
bun run build
```
