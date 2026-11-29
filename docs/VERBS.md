# Verbs

Every operation `@inixiative/infra` performs has one verb, one public name per resource it acts on,
and one implementation. `tests/verbs.test.ts` enforces that every exported symbol across all six
entry points (`src/index.ts`, `src/railway/index.ts`, `src/render/index.ts`, `src/fly/index.ts`,
`src/firecracker/index.ts`, `src/lifecycle/index.ts`) is documented here, no stale symbols remain
in this file, and no public export uses the banned `get*` prefix (`R-2026-11-17-07`).

## Core transport, errors, and registries (`src/core/`, `src/drivers.ts`)

| Verb | Name | What it does |
| --- | --- | --- |
| send | `sendInfraRequest` | Sends a JSON HTTP (or Unix-socket) request with bearer auth, `redirect: 'error'`, redacted error excerpts, and timeout mapped to `InfraError`. |
| send | `sendUnixSocketHttpRequest` | Sends a JSON HTTP request over a local Unix domain socket using `node:http` for Node.js runtime compatibility. |
| normalize | `stripTrailingSlash` | Strips trailing slashes from a provider base API URL. |
| construct | `InfraError` | Typed infrastructure error carrying a snake_case `InfraErrorCode`, `retryable` flag, optional HTTP status, and provider id. |
| map | `infraErrorForStatus` | Maps an HTTP status code to the matching `InfraError` code and message. |
| narrow | `isInfraError` | Type guard checking whether an unknown error is an `InfraError` (optionally with a specific code). |
| assert | `requireNonEmpty` | Returns a non-empty string or throws `InfraError('invalid_request')`. |
| filter | `ignoreNotFound` | Swallows `InfraError('not_found')` and rethrows any other error. |
| assert | `assertNoEgressAllowlist` | Fails closed with `InfraError('invalid_request')` when a caller supplies an egress allowlist to a driver that does not enforce one. |
| narrow | `isInfraProvider` | Type guard checking whether a string is a known `InfraProviderId`. |
| narrow | `isImplementedInfraProvider` | Type guard checking whether a string is a provider with an implemented `InfrastructureResourceDriver`. |
| narrow | `isArchiveHostingProvider` | Type guard checking whether a string is a provider with an implemented `ArchiveHostingDriver`. |
| look up | `infraProviderDescriptor` | Returns the capability descriptor for an `InfraProviderId` from `INFRA_PROVIDERS`. |
| look up | `infrastructureResourceDriverForProvider` | Returns the stateless `InfrastructureResourceDriver` for an `ImplementedInfraProvider`. |
| look up | `archiveHostingDriverForProvider` | Returns the stateless `ArchiveHostingDriver` for an `ArchiveHostingProvider`. |
| resolve | `archiveTokenOrThrow` | Returns the Archive server token from an `ArchiveDeployment`, throwing `InfraError('authentication_failed')` when absent. |

Constants and registries: `INFRA_REQUEST_TIMEOUT_MS`, `IMPLEMENTED_INFRA_PROVIDERS`,
`PLANNED_INFRA_PROVIDERS`, `ARCHIVE_HOSTING_PROVIDERS`, `INFRA_PROVIDERS`, `INFRASTRUCTURE_RESOURCE_DRIVERS`,
`ARCHIVE_HOSTING_DRIVERS`, `ARCHIVE_IMAGE`, `ARCHIVE_PORT`, `ARCHIVE_DATABASE`.

## Railway (`src/railway/`)

| Verb | Name | What it does |
| --- | --- | --- |
| send | `sendRailwayGraphql` | Executes a Railway GraphQL query or mutation and translates GraphQL errors and extension codes into `InfraError`. |
| fetch | `fetchRailwayWorkspaces` | Lists the workspaces accessible to a Railway API token. |
| fetch | `fetchRailwayProjectByName` | Paginates a workspace's Railway projects to find one matching a name. |
| create | `createRailwayProject` | Creates a new Railway project in a workspace with a default environment. |
| ensure | `ensureRailwayProject` | Reuses existing IDs, looks up environments when only `projectId` is known, or adopts/creates a Railway project and its primary environment. |
| fetch | `fetchRailwayProjectEnvironments` | Paginates all environments belonging to a Railway project. |
| rename | `renameRailwayEnvironment` | Renames a Railway environment by ID. |
| ensure | `ensureRailwayService` | Paginates a project's services to find a named service or creates it in the target environment. |
| rename | `renameRailwayService` | Renames a Railway service by ID. |
| update | `updateRailwayServiceInstance` | Updates a Railway service instance's source, healthcheck, root directory, or commands. |
| fetch | `fetchRailwayServiceGitHubConnectionStatus` | Checks whether a Railway service instance has a connected GitHub repository source. |
| connect | `connectRailwayServiceToGitHub` | Links a Railway service instance to a GitHub repo and ensures an auto-deploy trigger for the branch. |
| fetch | `fetchRailwayProjectVolumes` | Paginates all volumes belonging to a Railway project. |
| ensure | `ensureRailwayVolume` | Ensures a Railway service has a volume mounted at a specific `mountPath` in the target environment. |
| rename | `renameRailwayVolume` | Renames a Railway volume by ID. |
| fetch | `fetchRailwayServiceVariables` | Fetches unrendered environment variables for a Railway service instance. |
| upsert | `upsertRailwayServiceVariables` | Upserts environment variables on a Railway service instance. |
| fetch | `fetchRailwayServiceInstance` | Fetches latest deployment status, domains, and source repo for a Railway service instance. |
| deploy | `deployRailwayServiceInstance` | Triggers a `serviceInstanceDeployV2` deployment (optionally pinned to a `commitSha`) and returns the new deployment ID. |
| deploy | `deployRailwayServiceLatestCommit` | Triggers a `serviceInstanceDeploy` mutation to deploy the latest commit of a connected repository. |
| fetch | `fetchRailwayDeploymentStatus` | Fetches the current status string of a Railway deployment by ID. |
| stop | `stopRailwayDeployment` | Stops a running Railway deployment by ID. |
| ensure | `ensureRailwayServiceDomain` | Reuses an existing Railway service domain or creates one targeting the optional port. |
| fetch | `fetchRailwayProjectBuckets` | Lists S3-compatible buckets attached to a Railway project. |
| create | `createRailwayBucket` | Creates an S3-compatible bucket in a Railway project. |
| ensure | `ensureRailwayBucket` | Finds an existing named Railway bucket in a project or creates one. |
| fetch | `fetchRailwayBucketCredentials` | Fetches S3 access credentials and endpoint for a Railway bucket in an environment. |
| delete | `deleteRailwayService` | Deletes a Railway service by ID, ignoring `not_found`. |
| schedule | `scheduleRailwayProjectDelete` | Schedules a Railway project for deletion by ID, ignoring `not_found`. |

Drivers and constants: `RAILWAY_API_URL`, `RAILWAY_DATABASE_SERVICE`, `RAILWAY_ARCHIVE_SERVICE`,
`railwayArchiveDriver`, `railwayInfrastructureResourceDriver`.

## Render (`src/render/`)

| Verb | Name | What it does |
| --- | --- | --- |
| send | `sendRenderRequest` | Sends a Render REST API request with bearer authentication. |
| delete | `deleteRenderResource` | Deletes a Render REST resource, ignoring `not_found`. |
| fetch | `fetchRenderOwners` | Paginates all Render owners (workspaces) accessible to an API token with repeated-cursor loop protection. |
| look up | `renderPlanForMemoryMb` | Maps a requested memory size in MB to the smallest Render service plan tier (`starter` through `pro_ultra`). |

Drivers and constants: `RENDER_API_URL`, `RENDER_REGION`, `RENDER_DATABASE_PLAN`,
`RENDER_SERVICE_PLAN`, `RENDER_PLAN_TIERS`, `RENDER_FAILED_DEPLOY_STATUSES`,
`RENDER_ENDED_DEPLOY_STATUSES`, `renderArchiveDriver`, `renderInfrastructureResourceDriver`.

## Fly.io Machines (`src/fly/`)

| Verb | Name | What it does |
| --- | --- | --- |
| send | `sendFlyRequest` | Sends a Fly.io Machines REST API request with bearer authentication. |

Drivers and constants: `FLY_MACHINES_API_URL`, `FLY_SUSPEND_MAX_MEMORY_MB`, `flyInfrastructureResourceDriver`.

## Firecracker (`src/firecracker/`)

| Verb | Name | What it does |
| --- | --- | --- |
| send | `sendFirecrackerRequest` | Sends a Firecracker VMM control-plane request over Unix domain socket or HTTP URL. |

Drivers and constants: `FIRECRACKER_DEFAULT_BASE_URL`, `firecrackerInfrastructureResourceDriver`.

## Infrastructure resource lifecycle, staggered wakes, and cost projection (`src/lifecycle/`)

| Verb | Name | What it does |
| --- | --- | --- |
| look up | `defaultInfrastructureResourceLifecyclePolicy` | Returns the default lifecycle and wind-down policy for a generic `InfrastructureResourceClass` (`warm-interactive`, `warm-pool`, `batch-worker`, `ephemeral-session`, `always-on`). |
| evaluate | `evaluateInfrastructureResourceLifecycle` | Deterministically decides the next lifecycle action (`none`, `prewarm`, `drain`, `suspend`, `terminate`, `recycle`) from an infrastructure resource snapshot, timestamp, and policy. |
| plan | `planStaggeredWakes` | Deduplicates and partitions concurrent wake requests into immediate launches and monotonically spaced/deferred launches to prevent thundering herds. |
| project | `projectHostingMonthlyCost` | Projects raw provider COGS and marked-up monthly hosting price from active/suspended hours, memory, vCPUs, and rootfs size. |

Constants: `INFRASTRUCTURE_RESOURCE_LIFECYCLE_STATES`, `INFRASTRUCTURE_RESOURCE_CLASSES`, `HOSTING_PRICING_RATES`.

Two state lists, not one: `InfrastructureResourceLifecycleState` is where Kingdom holds a resource in its own lifecycle (the same eleven values as Kingdom's `InfrastructureResourceState` column); `InfrastructureResourceRuntimeState` is what a provider reports the resource doing right now, normalized from its raw `providerState`.

## Provider operations (`src/vercel/`, `src/planetscale/`, `src/cloudflare/`, `src/infisical/`, `src/resend/`)

These five providers are built on `@inixiative/api-client` operations (R-2026-11-29-02). Each HTTP call
is one operation, made with `makeApiOperation`, called `(client, input, options?)`, and filed by its
key in the provider's `<provider>Operations` registry (`defineApiOperations`). A function that runs
several of one provider's operations in order is a service (`src/<provider>/services/`); services are
never registered as operations. Every failure is an `ApiError`. Each `make<Provider>Client(tokenSource,
{ send?, baseUrl? })` returns a plain `ApiClient`. Every operation declares its provider's
`readError`, so a failed answer keeps what the provider said in `detail` and its status in
`providerStatus`; the cases a caller branches on get their own code: `vercel_custom_environment_limit`
(the Hobby plan's custom environment limit), `github_not_installed` and
`github_login_connection_required` (linking a repository), `planetscale_branch_not_ready` (a branch
still starting, or a wait that ran out). A sync that exists with other settings is `conflict`; a CLI
that is not installed is `cli_not_installed`. A read that may find nothing (`projects.read` on
Vercel, `pagesProjects.read`, PlanetScale `databases.read` and `branches.read`) answers `null` on a
404 instead of throwing. Where a
provider's only credential on a developer machine is a logged-in CLI, a `fetch<Provider>CliToken`
function is the token source; reading a CLI's stored login is not an API call, so it is not an
operation.

### Vercel (`src/vercel/`)

| Verb | Name | What it does |
| --- | --- | --- |
| make | `makeVercelClient` | Make an `ApiClient` for `https://api.vercel.com/` with bearer auth. |
| fetch | `fetchVercelCliToken` | Read the token a logged-in Vercel CLI stored in `com.vercel.cli/auth.json` (or a given global config directory). |
| ensure | `ensureVercelProject` | Read a project by name; create it when the read answers `null`. |

| Key | Request |
| --- | --- |
| `teams.list` | GET v2/teams |
| `projects.read` | GET v9/projects/:idOrName (`null` when missing) |
| `projects.create` | POST v11/projects (optionally connected to a GitHub repository) |
| `projects.update` | PATCH v9/projects/:idOrName |
| `projects.link` | POST v9/projects/:idOrName/link (the call `vercel git connect` makes; `github_not_installed`, `github_login_connection_required`) |
| `customEnvironments.create` | POST v9/projects/:idOrName/custom-environments (`vercel_custom_environment_limit`) |
| `gitNamespaces.list` | GET v1/integrations/git-namespaces |
| `envVars.create` | POST v10/projects/:idOrName/env (upsert when asked) |
| `deployments.create` | POST v13/deployments from a GitHub ref |

Constants and registries: `VERCEL_API_URL`, `vercelOperations`.

### PlanetScale (`src/planetscale/`)

| Verb | Name | What it does |
| --- | --- | --- |
| make | `makePlanetScaleClient` | Make an `ApiClient` for `https://api.planetscale.com/v1/`: `Authorization: <serviceTokenId>:<token>` when a service token id is given, bearer otherwise (a CLI login or a newer service token). |
| fetch | `fetchPlanetScaleCliToken` | Read the access token a logged-in `pscale` stored: the macOS keychain (service `pscale`, account `access-token`), else `~/.config/planetscale/access-token`. |
| ensure | `ensurePlanetScaleDatabase` | Read a database by name; create it when the read answers `null`. |
| ensure | `ensurePlanetScaleBranch` | Read a branch by name; when it is missing, wait for its parent to be ready and create it from the parent. |
| rename | `renamePlanetScaleBranch` | Rename a branch once it is ready, unless a branch with the new name already exists. |
| create | `createPlanetScaleRoleWhenBranchReady` | Wait for a branch to be ready, then create a role on it. |
| wait | `waitForPlanetScaleBranchReady` | Read a branch until it reports `ready`, every `intervalMs` (3 s), for at most `waitMs` (5 min); then `ApiError('planetscale_branch_not_ready')`. A missing branch is `provider_not_found`. |
| fetch | `fetchPlanetScaleEnabledRegions` | Walk every page of an organization's regions with `fetchAllApiPages` and keep the enabled ones. |
| build | `planetscaleRoleConnectionUrl` | Build a `postgresql://…/postgres` URL from a newly created role, or `null` when the role carries no password. |

| Key | Request |
| --- | --- |
| `organizations.list` | GET organizations (one page: `page`, `per_page`; walk them with `planetscalePagination`) |
| `organizations.read` | GET organizations/:organization |
| `regions.list` | GET organizations/:organization/regions |
| `databases.list` | GET organizations/:organization/databases |
| `databases.read` | GET organizations/:organization/databases/:database (`null` when missing) |
| `databases.create` | POST organizations/:organization/databases |
| `databases.update` | PATCH organizations/:organization/databases/:database |
| `branches.list` | GET …/databases/:database/branches |
| `branches.read` | GET …/branches/:branch (`null` when missing) |
| `branches.create` | POST …/branches |
| `branches.update` | PATCH …/branches/:branch (rename, deletion protection) |
| `branches.promote` | POST …/branches/:branch/promote |
| `branches.delete` | DELETE …/branches/:branch |
| `passwords.list` | GET …/branches/:branch/passwords |
| `passwords.create` | POST …/branches/:branch/passwords (MySQL) |
| `roles.create` | POST …/branches/:branch/roles (Postgres; inherits `postgres` unless told otherwise) |
| `serviceTokens.create` | POST organizations/:organization/service-tokens |

Every list operation answers one page, `{ data, next_page }`; `planetscalePagination` describes the paging for `fetchAllApiPages`, stopping when `next_page` is null.

Constants and registries: `PLANETSCALE_API_URL`, `planetscaleOperations`, `planetscalePagination`.

### Cloudflare (`src/cloudflare/`)

| Verb | Name | What it does |
| --- | --- | --- |
| make | `makeCloudflareClient` | Make an `ApiClient` for `https://api.cloudflare.com/client/v4/` with bearer auth. An answer whose envelope says `success: false` is `ApiError('provider_failed')` with Cloudflare's first error message as `detail`. |
| ensure | `ensureCloudflarePagesProject` | Read a Pages project; create it from its GitHub repository when the read answers `null`. |

| Key | Request |
| --- | --- |
| `accounts.list` | GET accounts |
| `tokens.verify` | GET user/tokens/verify |
| `pagesProjects.read` | GET accounts/:accountId/pages/projects/:projectName (`null` when missing) |
| `pagesProjects.create` | POST accounts/:accountId/pages/projects |
| `pagesProjects.update` | PATCH accounts/:accountId/pages/projects/:projectName (production branch, deployment env vars) |

Constants and registries: `CLOUDFLARE_API_URL`, `cloudflareOperations`.

### Infisical (`src/infisical/`)

| Verb | Name | What it does |
| --- | --- | --- |
| make | `makeInfisicalClient` | Make an `ApiClient` for `https://app.infisical.com/api/` with bearer auth. |
| fetch | `fetchInfisicalCliToken` | Run `infisical user get token` and read the user token a logged-in CLI prints. |
| build | `infisicalProjectSlug` | Build a project slug from a name: lowercase, dashes, at least five characters. |
| ensure | `ensureInfisicalProject` | List projects; create the named one, with its slug, when it is missing. |
| rename | `renameInfisicalEnvironment` | Read a project; rename one environment (dev → root) unless the new slug already exists. Answers `null` when neither exists. |
| ensure | `ensureInfisicalFolder` | List a path's folders; create the named one when it is missing. |
| ensure | `ensureInfisicalSecretImport` | List a path's imports; create the import when the same source environment and path is not imported. |
| ensure | `ensureInfisicalRailwayConnection` | List Railway connections; create the named one when it is missing. |
| ensure | `ensureInfisicalVercelConnection` | List Vercel connections; create the named one when it is missing. |
| ensure | `ensureInfisicalRailwaySync` | List Railway syncs; create the named one with secret deletion off, or accept the existing one only when it matches and has deletion off, else `ApiError('conflict')` naming what differs in `detail`. |
| ensure | `ensureInfisicalVercelSync` | List Vercel syncs; create the named one with secret deletion off, replace one whose branch drifted, accept one with deletion off, else `ApiError('conflict')`. |

| Key | Request |
| --- | --- |
| `organizations.list` | GET v1/organization (the Infisical CLI's call; not in the OpenAPI) |
| `organizations.read` | GET v1/organization/:organizationId |
| `projects.list` | GET v1/projects |
| `projects.read` | GET v1/projects/:projectId |
| `projects.create` | POST v1/projects |
| `projects.update` | PATCH v1/projects/:projectId |
| `environments.create` | POST v1/projects/:projectId/environments |
| `environments.update` | PATCH v1/projects/:projectId/environments/:environmentId |
| `environments.delete` | DELETE v1/projects/:projectId/environments/:environmentId |
| `folders.list` | GET v2/folders |
| `folders.create` | POST v2/folders |
| `secretImports.list` | GET v2/secret-imports |
| `secretImports.create` | POST v2/secret-imports |
| `secrets.read` | GET v4/secrets/:secretName |
| `secrets.set` | PATCH v4/secrets/batch with mode upsert |
| `railwayConnections.list` | GET v1/app-connections/railway |
| `railwayConnections.create` | POST v1/app-connections/railway |
| `vercelConnections.list` | GET v1/app-connections/vercel |
| `vercelConnections.create` | POST v1/app-connections/vercel |
| `railwaySyncs.list` | GET v1/secret-syncs/railway |
| `railwaySyncs.create` | POST v1/secret-syncs/railway |
| `vercelSyncs.list` | GET v1/secret-syncs/vercel |
| `vercelSyncs.create` | POST v1/secret-syncs/vercel |
| `vercelSyncs.delete` | DELETE v1/secret-syncs/vercel/:syncId |

Constants and registries: `INFISICAL_API_URL`, `infisicalOperations`.

### Resend (`src/resend/`)

| Verb | Name | What it does |
| --- | --- | --- |
| make | `makeResendClient` | Make an `ApiClient` for `https://api.resend.com/` with bearer auth (the API key). |
| ensure | `ensureResendDomain` | List domains; read the named one with its DNS records, or register it when it is missing. |

| Key | Request |
| --- | --- |
| `domains.create` | POST domains |
| `domains.list` | GET domains |
| `domains.read` | GET domains/:domainId |
| `domains.verify` | POST domains/:domainId/verify |

Constants and registries: `RESEND_API_URL`, `resendOperations`.

## Exported Types

`InfraErrorCode`, `InfraErrorDetails`, `InfraFetchOptions`, `ImplementedInfraProvider`,
`PlannedInfraProvider`, `ArchiveHostingProvider`, `InfraProviderId`, `InfraIsolationKind`,
`InfraBillingUnit`, `InfraProviderDescriptor`, `InfrastructureResourceCpuKind`, `InfrastructureResourceVolumeSpec`,
`InfrastructureResourcePortSpec`, `InfrastructureResourceNetworkInterfaceSpec`, `InfrastructureResourceCredentials`, `InfrastructureResourceSpec`,
`InfrastructureResourceHandle`, `InfrastructureResourceRuntimeState`, `InfrastructureResourceStatus`, `InfrastructureResourceUsage`, `InfrastructureResourceDriver`,
`ArchiveDeploymentIds`, `ArchiveDeployment`, `HostingWorkspace`, `ImageDeployStatus`,
`ArchiveHostingDriver`, `RailwayNamedResource`, `RailwayProjectSummary`,
`RailwayServiceInstanceInfo`, `RailwayServiceInstanceUpdateInput`, `RailwayBucketCredentials`,
`RenderPlanId`, `RenderPlanTier`, `RenderRequestInit`, `FlyRequestInit`, `FirecrackerTransport`,
`FirecrackerRequestInit`, `InfrastructureResourceLifecycleState`, `InfrastructureResourceClass`, `WarmRetentionMode`,
`WorkingHoursSchedule`, `InfrastructureResourceIdleAction`, `InfrastructureResourceLifecyclePolicy`,
`InfrastructureResourceLifecyclePolicyOptions`, `InfrastructureResourceLifecycleSnapshot`, `InfrastructureResourceLifecycleAction`,
`InfrastructureResourceLifecycleDecision`, `StaggeredWakeRequest`, `StaggeredWakeOptions`, `DeferredWakeReason`,
`DeferredWake`, `StaggeredWakePlan`, `HostingCostProjectionInput`, `HostingCostProjection`.
`PlanetScaleReadyWaitOptions`, `VercelTeam`, `VercelProject`, `VercelGitNamespace`,
`VercelEnvironmentTarget`, `PlanetScaleOrganization`, `PlanetScaleRegion`, `PlanetScaleDatabase`,
`PlanetScaleBranch`, `PlanetScalePassword`, `PlanetScaleRole`, `PlanetScaleServiceToken`,
`CloudflareAccount`, `CloudflarePagesProject`, `CloudflarePagesEnvVars`, `InfisicalOrganization`,
`InfisicalProject`, `InfisicalEnvironment`, `InfisicalFolder`, `InfisicalSecretImport`,
`InfisicalAppConnection`, `InfisicalRailwaySync`, `InfisicalVercelSync`, `ResendDomain`.
