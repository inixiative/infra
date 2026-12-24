# @inixiative/infra

> One of the [inixiative](https://www.inixiative.com) building blocks. Stop rediscovering what you need to build. See [all the projects](https://github.com/inixiative).

Typed TypeScript infrastructure operations across 9 cloud providers (Railway, Render, Fly.io Machines, Firecracker, Vercel, PlanetScale, Cloudflare Pages, Infisical, and Resend) built on [`@inixiative/api-client`](https://github.com/inixiative/api-client): 136 single-request operations, idempotent multi-step services, a shared compute contract across 4 runtimes, and a pure lifecycle, staggered-wake, and monthly cost-projection engine. Every failure throws `@inixiative/api-client`'s `ApiError` with one shared retry classifier, and every subpath stays tree-shakeable with a browser-safe `/providers` entry point. MIT licensed.

[Verb catalog (`docs/VERBS.md`)](./docs/VERBS.md): every exported symbol, type, service, retry rule, and all 136 catalog operation keys across all 12 entry points, enforced by `tests/verbs.test.ts`.

## Four building blocks

| Layer | What it provides | Entry point |
| --- | --- | --- |
| [Operations and services](#operations-services-and-clients) | 136 Zod-validated single-request operations (`<provider>Operations`) plus multi-step `ensure*` and wait services. | `@inixiative/infra/<provider>` |
| [Compute contract](#four-compute-runtimes-one-contract) | Seven shared services (`provision`, `suspend`, `wake`, `status`, `list`, `usage`, `destroy`) across Railway, Render, Fly.io Machines, and Firecracker. | `@inixiative/infra` |
| [Pure lifecycle engine](#pure-lifecycle-staggered-wakes-and-cost-projection) | Deterministic, no-I/O idle wind-down decisions, anti-stampede wake planning, and provider-aware monthly cost projections. | `@inixiative/infra/lifecycle` |
| [Provider metadata](#entry-points-and-exports) | Provider IDs, capability descriptors (`INFRA_PROVIDERS`), and type guards with zero operations or schemas for browser bundles. | `@inixiative/infra/providers` |

## Install

```bash
bun add @inixiative/infra zod
# or
npm install @inixiative/infra zod
```

`zod` (`^4.3.6`) is a peer dependency. `@inixiative/api-client` (`^0.2.8`) installs automatically as a direct dependency and stays external in built bundles, so `error instanceof ApiError` holds in both ESM and CJS builds, each against `@inixiative/api-client`'s matching format.

## Operations, services, and clients

`@inixiative/infra` separates single requests from multi-step workflows:

- **Operations** represent one request to a provider, built with `makeApiOperation` (from `@inixiative/api-client/operation`) and exported on each provider's `<provider>Operations` registry by catalog key (`machines.read`, `services.create`, `branches.create`). Every operation takes `(client, input, options?)`, validates inputs with Zod before sending, and maps provider failures to `ApiError`.
- **Services** orchestrate multiple operations in sequence with the same `(client, input, options?)` signature (such as finding or creating a resource, checking for config drift, or polling until a workflow finishes). Services are never registered as operations.
- **Clients** follow `@inixiative/api-client`'s `{ baseUrl, auth?, send? }` shape. `makeBearerClient({ baseUrl, token, send? })` wraps an async token source for Bearer-authenticated providers, `makePlanetScaleClient(tokenSource, { serviceTokenId? })` formats PlanetScale's `<id>:<token>` service tokens or Bearer logins, and `makeUnixSocketSend(socketPath)` sends Firecracker VMM requests over a local Unix domain socket. Attach a custom `send` for recording, metering, or rate limiting ([Composing a shared transport](#composing-a-shared-transport)).
- **Per-call options** pass through from `@inixiative/api-client` (`auth`, `logger`, `retry`, `signal`, `timeoutMs`). Services forward them to every underlying operation, except where a long-poll wait sets its own request timeout (Fly's settled-state wait uses `40_000` ms so the HTTP call outlives Fly's 30 s server-side wait).
- **CLI token sources** read an existing local CLI login when a developer machine has no static API key: `fetchRailwayCliToken`, `fetchVercelCliToken`, `fetchPlanetScaleCliToken`, and `fetchInfisicalCliToken` (documented in [docs/VERBS.md](./docs/VERBS.md)).

```ts
import { makeBearerClient } from '@inixiative/infra';
import {
  ensureFlyApp,
  FLY_MACHINES_API_URL,
  flyInfrastructureResourceServices,
  flyOperations,
} from '@inixiative/infra/fly';

const flyToken = process.env.FLY_API_TOKEN ?? '';
const fly = makeBearerClient({
  baseUrl: FLY_MACHINES_API_URL,
  token: async () => flyToken,
});

await ensureFlyApp(fly, {
  appName: 'acme-workers',
  orgSlug: 'acme',
  network: 'acme-isolated',
});

const handle = await flyInfrastructureResourceServices.provisionInfrastructureResource(fly, {
  appName: 'acme-workers',
  spec: {
    name: 'worker-1',
    image: 'ghcr.io/acme/worker:1.4.0',
    memoryMb: 1024,
    vcpus: 1,
    region: 'iad',
    port: { internalPort: 8080, publicHttps: true },
    healthcheckPath: '/healthz',
  },
});

await flyInfrastructureResourceServices.suspendInfrastructureResource(fly, handle, {
  signal: AbortSignal.timeout(60_000),
});

const machine = await flyOperations['machines.read'](fly, {
  appName: 'acme-workers',
  machineId: handle.externalId,
});
```

- **`ensureFlyApp`:** Reads `acme-workers`, creates it on the custom `acme-isolated` private network (Fly's 6PN) if missing, recovers concurrent 409/422 creation races, and throws `ApiError('conflict')` if an existing app belongs to a different org or network.
- **`provisionInfrastructureResource`:** Returns an `InfrastructureResourceHandle` carrying provider-scoped fields later calls require (`appName`, `externalId`, `memoryMb`, `vcpus`, `url`, `metadata.instanceId`). Passing a non-empty `egressAllowlist` throws `ApiError('invalid_request')` before any HTTP request because none of the implemented providers enforce outbound allowlists.
- **`suspendInfrastructureResource`:** Verifies memory does not exceed `FLY_SUSPEND_MAX_MEMORY_MB` (`2048`), calls `machines.suspend`, and waits until the Machine settles in `suspended`. Passing `signal` bounds the entire multi-step sequence.
- **Direct operations:** Calling `flyOperations['machines.read']` returns the Zod-parsed Machine (`id`, `name`, `state`, `region`, `instance_id`, `created_at`, `updated_at`, `config.image`/`guest`/`metadata`, `events`); unrecognized provider fields are stripped.

## Four compute runtimes, one contract

Railway, Render, Fly.io Machines, and Firecracker each implement `InfrastructureResourceServices<ProvisionInput, ListInput>` (7 methods: `provisionInfrastructureResource`, `suspendInfrastructureResource`, `wakeInfrastructureResource`, `fetchInfrastructureResourceStatus`, `fetchInfrastructureResources`, `fetchInfrastructureResourceUsage`, and `destroyInfrastructureResource`). All four are registered in `infrastructureResourceServicesByProvider` and described in `INFRA_PROVIDERS`.

| Provider | Isolation | Suspend behavior | Provision input |
| --- | --- | --- | --- |
| `railway` | Container | Stops active deployment (no memory snapshot) | `{ spec, workspaceId?, projectId?, environmentId? }` |
| `render` | Container | Suspends service (no memory snapshot) | `{ workspaceId, spec }` |
| `fly` | MicroVM | Memory snapshot up to `2048` MB RAM | `{ appName, spec }` |
| `firecracker` | MicroVM | Pauses VM and writes full memory + state snapshot | `{ spec }` |

`PLANNED_INFRA_PROVIDERS` (`aws`, `gcp`, `azure`) also have capability entries in `INFRA_PROVIDERS` with `implemented: false` so planners and cost calculators can reason about them before adapters land. For managed deployments of an Archive server (a session-capture HTTP service and its Postgres database) on Railway and Render, see `archiveHostingServicesByProvider` in [Archive hosting services](./docs/VERBS.md#archive-hosting-services).

Firecracker uses the same seven services over a local Unix domain socket through `makeUnixSocketSend`:

```ts
import { infraProviderDescriptor, makeUnixSocketSend } from '@inixiative/infra';
import {
  FIRECRACKER_DEFAULT_BASE_URL,
  firecrackerInfrastructureResourceServices,
} from '@inixiative/infra/firecracker';

const capabilities = infraProviderDescriptor('firecracker');
// { id: 'firecracker', isolation: 'microvm', supportsSuspend: true, ... }

const firecracker = {
  baseUrl: FIRECRACKER_DEFAULT_BASE_URL,
  send: makeUnixSocketSend('/run/firecracker/worker-1.sock', { timeoutMs: 30_000 }),
};

const vmHandle = await firecrackerInfrastructureResourceServices.provisionInfrastructureResource(
  firecracker,
  {
    spec: {
      name: 'worker-1',
      image: '/var/lib/firecracker/worker-rootfs.ext4',
      memoryMb: 1024,
      vcpus: 1,
      snapshotPath: '/var/lib/firecracker/snapshots/worker-1.snap',
      memFilePath: '/var/lib/firecracker/snapshots/worker-1.mem',
      trackDirtyPages: true,
    },
  },
);

await firecrackerInfrastructureResourceServices.suspendInfrastructureResource(
  firecracker,
  vmHandle,
);
```

- **`FIRECRACKER_DEFAULT_BASE_URL` and `makeUnixSocketSend`:** `FIRECRACKER_DEFAULT_BASE_URL` is the placeholder host `http://localhost/` because the local Unix socket path does the routing. `makeUnixSocketSend` sends HTTP over `node:http` to `socketPath`, enforces both the request signal and its own timeout (30 s default), and refuses redirects the same way `fetch` does when `redirect: 'error'` is set.
- **`provisionInfrastructureResource`:** Configures `machine-config` (`trackDirtyPages: true` enables dirty-page tracking for differential snapshots), `boot-source` (defaulting to `/var/lib/firecracker/vmlinux` and `console=ttyS0 reboot=k panic=1 pci=off` unless `kernelImagePath` or `bootArgs` are set on `spec`), the `rootfs` drive, optional attached data drive and network interface, runs `InstanceStart`, and reads back the VMM version.
- **`suspendInfrastructureResource`:** Pauses the VM (`PATCH /vm`) and writes full snapshot and memory files to `snapshotPath` and `memFilePath` for later restore through `wakeInfrastructureResource`.

## All nine providers

Every provider subpath follows the same operation-and-service split across compute runtimes and project bootstrap APIs:

| Provider | Subpath | Ops | Protocol and client | Key exports |
| --- | --- | --- | --- | --- |
| Railway | `./railway` | 37 | GraphQL + `makeBearerClient` | `ensureRailwayProject`, `ensureRailwayDatabase`, `ensureRailwayService`, `ensureRailwayVolume`, `ensureRailwayBucketInstance`, `connectRailwayServiceToGitHub` |
| Render | `./render` | 16 | REST + `makeBearerClient` | `renderInfrastructureResourceServices`, `renderArchiveHostingServices`, `renderPlanForMemoryMb` |
| Fly.io Machines | `./fly` | 13 | REST + `makeBearerClient` | `flyInfrastructureResourceServices`, `ensureFlyApp`, `ensureFlyVolume` |
| Firecracker | `./firecracker` | 9 | VMM HTTP + `makeUnixSocketSend` | `firecrackerInfrastructureResourceServices` |
| Vercel | `./vercel` | 10 | REST + `makeBearerClient` | `ensureVercelProject`, `fetchVercelCliToken` |
| PlanetScale | `./planetscale` | 17 | REST + `makePlanetScaleClient` | `ensurePlanetScaleDatabase`, `ensurePlanetScaleBranch`, `createPlanetScaleRoleWhenBranchReady`, `planetscaleRoleConnectionUrl` |
| Cloudflare | `./cloudflare` | 5 | REST + `makeBearerClient` | `ensureCloudflarePagesProject` |
| Infisical | `./infisical` | 25 | REST + `makeBearerClient` | `ensureInfisicalProject`, `ensureInfisicalFolder`, `ensureInfisicalSecretImport`, `ensureInfisicalRailwaySync`, `ensureInfisicalVercelSync` |
| Resend | `./resend` | 4 | REST + `makeBearerClient` | `ensureResendDomain` |

Idempotent setup services read first (treating 404 as `null` on Vercel `projects.read`, Fly `apps.read`, Cloudflare `pagesProjects.read`, and PlanetScale `databases.read` and `branches.read`), wait for asynchronous readiness where required, and fail with `ApiError('conflict')` if an existing resource has incompatible settings (for example, `ensureInfisicalRailwaySync` refuses an existing sync that has secret deletion enabled).

```ts
import {
  createPlanetScaleRoleWhenBranchReady,
  ensurePlanetScaleBranch,
  makePlanetScaleClient,
  planetscaleRoleConnectionUrl,
} from '@inixiative/infra/planetscale';

const pscaleToken = process.env.PLANETSCALE_SERVICE_TOKEN ?? '';
const pscale = makePlanetScaleClient(async () => pscaleToken, {
  serviceTokenId: process.env.PLANETSCALE_SERVICE_TOKEN_ID,
});

await ensurePlanetScaleBranch(pscale, {
  organization: 'acme',
  database: 'workers-db',
  name: 'staging',
  parentBranch: 'main',
});

const role = await createPlanetScaleRoleWhenBranchReady(pscale, {
  organization: 'acme',
  database: 'workers-db',
  branch: 'staging',
  name: 'worker-app',
});

const connectionUrl = planetscaleRoleConnectionUrl(role);
// 'postgresql://<url-encoded username>:<url-encoded password>@<access_host_url>:5432/postgres' (or null if no password)
```

- **`makePlanetScaleClient`:** Sends `Authorization: <serviceTokenId>:<token>` when `serviceTokenId` is set, and falls back to `Bearer <token>` for CLI tokens or newer bearer service tokens.
- **`ensurePlanetScaleBranch` and `createPlanetScaleRoleWhenBranchReady`:** `ensurePlanetScaleBranch` returns the existing `staging` branch if found, or polls `main` until ready and creates `staging` from it. `createPlanetScaleRoleWhenBranchReady` waits for `staging` to become ready and creates a Postgres role inheriting `['postgres']` by default. Readiness waits poll every 3 s (`intervalMs`) and fail after 5 min (`waitMs`) with `provider_temporarily_unavailable` (`providerStatus: 408`), or `provider_not_found` if the branch never appears; override either via `ReadyWaitOptions` (exported from `@inixiative/infra`).
- **Pagination:** List operations return one page (`{ data, next_page }` on PlanetScale, `{ items, nextCursor }` on Render, Relay edges on Railway). Use `planetscalePagination` with `fetchAllApiPages` (imported from `@inixiative/api-client/http/pagination`), or `fetchAllRailwayNodes` for Railway connections.

## Pure lifecycle, staggered wakes, and cost projection

`@inixiative/infra/lifecycle` contains pure functions with zero I/O or timers. Callers pass an explicit `nowMs` timestamp and receive deterministic decisions and scheduling deadlines, throwing `RangeError` on invalid numbers (negative durations, `NaN`, or monthly hours exceeding `730`).

### Lifecycle evaluation

Five built-in `InfrastructureResourceClass` profiles supply defaults through `defaultInfrastructureResourceLifecyclePolicy`: `warm-interactive` (8 min suspend / 3 h stop, no lifetime or suspension limit: its age counts time asleep, so a limit would destroy it right after it wakes), `warm-pool` (5 min idle by default, or 60 min when `warmRetentionMode: 'extended'` is passed to `defaultInfrastructureResourceLifecyclePolicy('warm-pool', { warmRetentionMode: 'extended' })` or set on the snapshot when no explicit policy is passed), `batch-worker` (5 min idle terminate, 4 h max lifetime), `ephemeral-session` (15 min idle, 30 min pending-approval grace, requires `archiveFlushed: true` so captured session data finishes flushing to the Archive before wind-down), and `always-on` (`keep_warm`).

```ts
import {
  defaultInfrastructureResourceLifecyclePolicy,
  evaluateInfrastructureResourceLifecycle,
} from '@inixiative/infra/lifecycle';

const nowMs = Date.parse('2026-06-01T12:00:00.000Z');
const policy = defaultInfrastructureResourceLifecyclePolicy('warm-interactive');

// Idle for 10 min on Fly (supportsSuspend: true -> 8 min idleSuspendMs): starts draining
const idleDecision = evaluateInfrastructureResourceLifecycle(
  {
    infrastructureResourceClass: 'warm-interactive',
    provider: 'fly',
    state: 'warm',
    createdAtMs: nowMs - 60 * 60_000,
    lastActivityAtMs: nowMs - 10 * 60_000,
    stateEnteredAtMs: nowMs - 10 * 60_000,
    inFlightTurns: 0,
    activeBackgroundShells: 0,
    archiveFlushed: true,
    provisionedMemoryMb: 1024,
    rssMemoryMb: 420,
  },
  nowMs,
  policy,
);
// { action: 'drain', reason: 'idle_timeout_reached', nextCheckAtMs: nowMs + 60_000 (drainGraceMs) }

// Once draining with zero active work and memory <= Fly's 2048 MB suspend cap: suspends
const drainingDecision = evaluateInfrastructureResourceLifecycle(
  {
    infrastructureResourceClass: 'warm-interactive',
    provider: 'fly',
    state: 'draining',
    createdAtMs: nowMs - 60 * 60_000,
    lastActivityAtMs: nowMs - 11 * 60_000,
    stateEnteredAtMs: nowMs - 60_000,
    inFlightTurns: 0,
    activeBackgroundShells: 0,
    archiveFlushed: true,
    provisionedMemoryMb: 1024,
    rssMemoryMb: 420,
  },
  nowMs,
  policy,
);
// { action: 'suspend', reason: 'drain_complete_ready_to_suspend', nextCheckAtMs: null }
```

- **Provider-aware thresholds:** On Railway (`supportsSuspend: false`), the same `warm-interactive` snapshot waits for `idleStopMs` (3 hours) instead of `idleSuspendMs` (8 minutes). On Fly, a Machine whose `provisionedMemoryMb` exceeds `2048` MB triggers `recycle` (or `terminate` when `hardMemoryCapMb` is `null`) instead of `suspend`.
- **Active work protection:** Non-zero `inFlightTurns` or `activeBackgroundShells` block idle drain until work finishes; only `maxLifetimeMs` plus `drainGraceMs` forces termination.
- **Working-hours prewarm:** Pass `{ workingHoursPrewarm: { timezoneOffsetMinutes, startHour, endHour, weekdaysOnly, prewarmLeadMs } }` to `defaultInfrastructureResourceLifecyclePolicy('warm-interactive' | 'warm-pool', options)` (ignored on the other three classes; supports overnight windows when `endHour <= startHour`) to emit `prewarm` for suspended resources and prevent oscillation during the window.

### Staggered wakes and monthly cost projection

`planStaggeredWakes` deduplicates concurrent wake requests by `infrastructureResourceId` (keeping the highest priority, then earliest timestamp) and splits them into `launchNow` and `defer` with monotonic `earliestLaunchAtMs` values. `projectHostingMonthlyCost` estimates monthly compute, suspended storage, raw cost, marked-up price, and margin from `HOSTING_PRICING_RATES` and `RENDER_PLAN_TIERS`.

```ts
import { planStaggeredWakes, projectHostingMonthlyCost } from '@inixiative/infra/lifecycle';

const nowMs = Date.parse('2026-06-01T12:00:00.000Z');

const wakePlan = planStaggeredWakes(
  [
    { infrastructureResourceId: 'worker-a', priority: 1, requestedAtMs: nowMs },
    { infrastructureResourceId: 'worker-b', priority: 10, requestedAtMs: nowMs + 50 },
    { infrastructureResourceId: 'worker-c', priority: 5, requestedAtMs: nowMs + 100 },
    { infrastructureResourceId: 'worker-b', priority: 2, requestedAtMs: nowMs + 200 },
  ],
  nowMs,
  { maxConcurrentWakes: 2, minSpacingMs: 500 },
);
// wakePlan.launchNow -> [worker-b (priority 10)]
// wakePlan.defer -> [
//   { request: worker-c, earliestLaunchAtMs: nowMs + 500, reason: 'spacing_interval' },
//   { request: worker-a, earliestLaunchAtMs: nowMs + 1000, reason: 'concurrency_limit' },
// ]

const flyCost = projectHostingMonthlyCost({
  provider: 'fly',
  memoryMb: 1024,
  vcpus: 1,
  activeHoursPerMonth: 160,
  suspendedHoursPerMonth: 570,
  rootfsGb: 10,
  markupMultiplier: 1.5,
});
// {
//   provider: 'fly',
//   activeComputeUsd: 1.4685,
//   suspendedStorageUsd: 1.1712,
//   rawMonthlyCostUsd: 2.6397,
//   markupMultiplier: 1.5,
//   markedUpMonthlyCostUsd: 3.9596,
//   marginUsd: 1.3199,
//   pricingBasis: 'provisioned Firecracker microVM per second while active + rootfs-only storage while suspended',
// }
```

- **`maxConcurrentWakes` and `minSpacingMs`:** `worker-b` launches immediately; `minSpacingMs: 500` delays `worker-c` to `nowMs + 500` while counting it against `maxConcurrentWakes: 2`, so `worker-a` hits `concurrency_limit` and waits one further spacing step (`nowMs + 1000`).

## Errors, retries, and deletes

Every provider failure throws `ApiError` from `@inixiative/api-client` with the provider's HTTP status in `providerStatus` and its own message in `detail` (with auth credentials redacted by `@inixiative/api-client`). There is no separate infra error class.

```ts
import { ApiError } from '@inixiative/api-client';
import { ignoreNotFound, isRetryableInfraError } from '@inixiative/infra';

// new ApiError(code, status?, retryAfterMs?, detail?, providerStatus?)
isRetryableInfraError(new ApiError('provider_rate_limited', 429)); // true
isRetryableInfraError(new ApiError('provider_failed', 502, null, null, 503)); // true (providerStatus >= 500)
isRetryableInfraError(new ApiError('provider_failed', 502, null, null, 422)); // false (providerStatus < 500)
isRetryableInfraError(new ApiError('provider_deploy_failed', 502, null, 'CRASHED')); // false
isRetryableInfraError(new ApiError('invalid_request', 400)); // false

// Swallow provider_not_found during idempotent teardown; rethrow every other error
await Promise.reject(new ApiError('provider_not_found', 404)).catch(ignoreNotFound); // undefined
```

`isRetryableInfraError` returns `true` for `provider_unreachable`, `provider_timeout`, `provider_rate_limited`, `provider_temporarily_unavailable` (including Fly/Railway/PlanetScale wait timeouts with `providerStatus: 408`), `provider_invalid_response`, `provider_empty_response`, and `provider_failed` with `providerStatus >= 500`. Provider-specific branching codes stay terminal: `provider_deploy_failed`, `conflict`, `cli_not_installed`, `vercel_custom_environment_limit`, `github_not_installed`, and `github_login_connection_required`. See the full retry table in [docs/VERBS.md](./docs/VERBS.md#telling-a-retryable-failure-from-a-terminal-one).

## Composing a shared transport

Because every provider client accepts `@inixiative/api-client`'s `ApiSend` (`(request: Request) => Promise<Response>`), one wrapper handles request metering, recording, or rate limiting across all nine providers:

```ts
import type { ApiSend } from '@inixiative/api-client';
import { makeBearerClient } from '@inixiative/infra';
import { FLY_MACHINES_API_URL } from '@inixiative/infra/fly';
import { makePlanetScaleClient } from '@inixiative/infra/planetscale';

const requestsByHost = new Map<string, number>();
const meteredSend: ApiSend = async (request) => {
  const host = new URL(request.url).host;
  requestsByHost.set(host, (requestsByHost.get(host) ?? 0) + 1);
  return fetch(request);
};

const fly = makeBearerClient({
  baseUrl: FLY_MACHINES_API_URL,
  token: async () => process.env.FLY_API_TOKEN ?? '',
  send: meteredSend,
});
const pscale = makePlanetScaleClient(async () => process.env.PLANETSCALE_SERVICE_TOKEN ?? '', {
  send: meteredSend,
});
```

## Entry points and exports

Every symbol is available from the root entry (`@inixiative/infra`) or from its dedicated subpath:

| Entry point | Contents |
| --- | --- |
| `@inixiative/infra` | Core contracts, `INFRA_PROVIDERS`, `infraProviderDescriptor`, `makeBearerClient`, `makeUnixSocketSend`, `ignoreNotFound`, `isRetryableInfraError`, `ReadyWaitOptions`, `infrastructureResourceServicesByProvider`, `archiveHostingServicesByProvider`, plus all provider and lifecycle re-exports. |
| `@inixiative/infra/providers` | Browser-safe subset: `INFRA_PROVIDERS`, `IMPLEMENTED_INFRA_PROVIDERS`, `ARCHIVE_HOSTING_PROVIDERS`, `isInfraProvider`, `isImplementedInfraProvider`, `isArchiveHostingProvider`, and provider ID types. Zero operations or Zod schemas. |
| `@inixiative/infra/lifecycle` | `defaultInfrastructureResourceLifecyclePolicy`, `evaluateInfrastructureResourceLifecycle`, `planStaggeredWakes`, `projectHostingMonthlyCost`, `HOSTING_PRICING_RATES`, `INFRASTRUCTURE_RESOURCE_CLASSES`, `INFRASTRUCTURE_RESOURCE_LIFECYCLE_STATES`, and lifecycle types. |
| `@inixiative/infra/railway` | `RAILWAY_API_URL`, `railwayOperations` (37), `railwayGraphqlErrorCode`, `fetchAllRailwayNodes`, `fetchRailwayCliToken`, `fetchRailwayProjectByName`, `fetchRailwayServiceVolume`, `ensureRailway*`, `waitForRailwayWorkflow`, `connectRailwayServiceToGitHub`, `railwayInfrastructureResourceServices`, `railwayArchiveHostingServices`, and Railway service/bucket constants. |
| `@inixiative/infra/render` | `RENDER_API_URL`, `renderOperations` (16), `RENDER_PLAN_TIERS`, `renderPlanForMemoryMb`, `renderInfrastructureResourceServices`, `renderArchiveHostingServices`, and plan/deploy status constants. |
| `@inixiative/infra/fly` | `FLY_MACHINES_API_URL`, `FLY_SUSPEND_MAX_MEMORY_MB`, `flyOperations` (13), `ensureFlyApp`, `ensureFlyVolume`, `flyInfrastructureResourceServices`. |
| `@inixiative/infra/firecracker` | `FIRECRACKER_DEFAULT_BASE_URL`, `firecrackerOperations` (9), `firecrackerInfrastructureResourceServices`. |
| `@inixiative/infra/vercel` | `VERCEL_API_URL`, `vercelOperations` (10), `ensureVercelProject`, `fetchVercelCliToken`. |
| `@inixiative/infra/planetscale` | `PLANETSCALE_API_URL`, `makePlanetScaleClient`, `planetscaleOperations` (17), `planetscalePagination`, `fetchPlanetScaleCliToken`, `ensurePlanetScaleDatabase`, `ensurePlanetScaleBranch`, `createPlanetScaleRoleWhenBranchReady`, `waitForPlanetScaleBranchReady`, `planetscaleRoleConnectionUrl`, `renamePlanetScaleBranch`, `fetchPlanetScaleEnabledRegions`. |
| `@inixiative/infra/cloudflare` | `CLOUDFLARE_API_URL`, `cloudflareOperations` (5), `ensureCloudflarePagesProject`. |
| `@inixiative/infra/infisical` | `INFISICAL_API_URL`, `infisicalOperations` (25), `fetchInfisicalCliToken`, `infisicalProjectSlug`, `renameInfisicalEnvironment`, `ensureInfisicalProject`, `ensureInfisicalFolder`, `ensureInfisicalSecretImport`, `ensureInfisicalRailwayConnection`, `ensureInfisicalVercelConnection`, `ensureInfisicalRailwaySync`, `ensureInfisicalVercelSync`. |
| `@inixiative/infra/resend` | `RESEND_API_URL`, `resendOperations` (4), `ensureResendDomain`. |

**Footprint (`v0.3.8`):** 8,922 lines (347.5 KB) of production TypeScript across 407 files in `src/`; 4,814 lines (174.3 KB) across 16 files in `tests/` (15 test files plus `tests/stubSend.ts`: 133 tests, 604 assertions).

## Contributing

Contributions are welcome. Read the [contributing guide](https://github.com/inixiative/.github/blob/main/CONTRIBUTING.md) before you open a pull request. Aron Greenspan and the inixiative project own inixiative. You keep ownership of what you contribute and give them full rights to use it under the contributor agreement.

## License

MIT
