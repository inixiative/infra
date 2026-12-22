# Verbs

Every operation `@inixiative/infra` performs has one verb, one public name per resource it acts on,
and one implementation. `tests/verbs.test.ts` enforces that every exported symbol across every
entry point (`src/index.ts` and one per provider folder plus `src/lifecycle/index.ts`) is documented here, no stale symbols remain
in this file, no public export uses the banned `get*` prefix, and every file
outside `lifecycle/` holds one named export.

The call shape is `@inixiative/api-client`'s: an **operation** is one request,
called `(client, input, options?)`; a **service** is a function that runs several operations in
order, with the same `(client, input, options?)` shape. Operations are reached through each
provider's `<provider>Operations`, keyed by their catalog key. Services are never operations, never
granted and never registered as one. A failed call throws `ApiError` from `@inixiative/api-client`.

### Telling a retryable failure from a terminal one

| `ApiError` | What failed | Retry? |
| --- | --- | --- |
| `provider_unreachable` | The provider could not be reached or redirected | Yes |
| `provider_timeout` | The request deadline passed before a whole answer arrived | Yes |
| `provider_rate_limited`, `retryAfterMs` when given | The provider throttled the call | Yes, after `retryAfterMs` |
| `provider_temporarily_unavailable` | The provider answered that it cannot do it yet: a Railway internal or unexplained GraphQL error, a Railway mutation that answered `false`, Railway bucket credentials not made yet, or a Fly `wait`, Railway workflow wait, or PlanetScale branch-ready wait that ran out of time (`providerStatus` 408) | Yes |
| `provider_failed`, `providerStatus` 500–599 | The provider failed (HTTP 5xx) | Yes |
| `provider_failed`, `providerStatus` 400–499; 401, 403 and 404 have their own codes | The provider refused the call (any other 4xx) | No |
| its mapped code (`railwayGraphqlErrorCode`), `providerStatus` null | A Railway GraphQL error with no HTTP failure | Only for `provider_rate_limited` |
| `provider_deploy_failed`, the provider's status in `detail` (`CRASHED`, `build_failed`, …) | A deploy the provider reports as failed | No |
| `provider_invalid_response`, `provider_empty_response` | The answer was not JSON, had no body, or had no GraphQL `data` | Yes |
| `invalid_request` | Infra refused the input before any request | No |

`isRetryableInfraError(error)` answers this table: a failure is retryable when its code is
`provider_unreachable`, `provider_timeout`, `provider_rate_limited`, `provider_temporarily_unavailable`,
`provider_invalid_response` or `provider_empty_response`, or it is `provider_failed` with a
`providerStatus` of 500 or more. Callers use it rather than restating the table. A failed Fly or Render answer keeps the provider's own error message in `detail`; api-client
redacts any credential the auth strategy added.

`apps.create`, `machines.create` and `volumes.create` (Fly), `services.create` (Render), `projects.create`, `environments.create`,
`services.create`, `serviceInstances.deploy` and `templates.deploy` (Railway), `snapshots.create` and `snapshots.load` (Firecracker),
`deployments.create` (Vercel), and `databases.create` and `branches.create` (PlanetScale)
declare a 30-second `timeoutMs` on their definitions; a call's own `timeoutMs` still wins. Every
other operation has api-client's 15-second default.

## Core (`src/core/`, the registries)

| Verb | Name | What it does |
| --- | --- | --- |
| make | `makeBearerClient` | Make an api-client client from `{ baseUrl, token, send? }` with bearer auth over an async token source: the client for Fly (`FLY_MACHINES_API_URL`), Render (`RENDER_API_URL`) and Railway (`RAILWAY_API_URL`). |
| make | `makeUnixSocketSend` | Make an api-client `send` that carries each request over a local Unix domain socket through `node:http`, ending at the request's deadline or its own (`timeoutMs`, 30 seconds by default), and refusing a redirect the way `fetch` does. |
| filter | `ignoreNotFound` | Swallow `ApiError('provider_not_found')` and rethrow any other error, for deletes that may find nothing. |
| read | `archiveTokenOrThrow` | Read the Archive server token from an `ArchiveDeployment`; throw `ApiError('invalid_request')` when it is absent. |
| narrow | `isInfraProvider` | Whether a string is a known `InfraProviderId`. |
| narrow | `isImplementedInfraProvider` | Whether a string is a provider with infrastructure resource services. |
| narrow | `isArchiveHostingProvider` | Whether a string is a provider with archive hosting services. |
| read | `infraProviderDescriptor` | The capability descriptor for an `InfraProviderId` from `INFRA_PROVIDERS`. |
| narrow | `isRetryableInfraError` | Whether a failed call is worth retrying, by the table above. |

Constants and registries: `IMPLEMENTED_INFRA_PROVIDERS`, `PLANNED_INFRA_PROVIDERS`,
`ARCHIVE_HOSTING_PROVIDERS`, `INFRA_PROVIDERS`, `ARCHIVE_IMAGE`, `ARCHIVE_PORT`, `ARCHIVE_DATABASE`,
`infrastructureResourceServicesByProvider` (every implemented provider's
`InfrastructureResourceServices`, checked with satisfies), `archiveHostingServicesByProvider`
(every archive host's `ArchiveHostingServices`, checked with satisfies).

### Infrastructure resource services

Every implemented provider implements the same seven services, typed by
`InfrastructureResourceServices<ProvisionInput, ListInput>`. A handle carries what later calls need
(`appName` on Fly, `environmentId` on Railway); a handle without it is `invalid_request`.

| Service | What it does |
| --- | --- |
| `provisionInfrastructureResource` | Create the resource from an `InfrastructureResourceSpec` and return its handle. Refuses an egress allowlist, which no provider enforces. |
| `suspendInfrastructureResource` | Stop the resource running and return the handle (Fly: memory snapshot; Firecracker: pause and snapshot; Render: suspend; Railway: stop the deployment). |
| `wakeInfrastructureResource` | Start it again and return the handle. |
| `fetchInfrastructureResourceStatus` | Its runtime state, normalized to `InfrastructureResourceRuntimeState`, with the provider's raw `providerState`. |
| `fetchInfrastructureResources` | The status of every resource in a scope (Fly app, Render workspace, Railway project and environment, the Firecracker VMM). |
| `fetchInfrastructureResourceUsage` | Active and suspended seconds over the provider's own record (Fly events); zeros with `metered: false` where the provider keeps none. |
| `destroyInfrastructureResource` | Delete it; a resource already gone is not an error. |

| Provider | Provision input | List input |
| --- | --- | --- |
| Fly | `{ appName, spec }` | `{ appName }` |
| Render | `{ workspaceId, spec }` | `{ workspaceId }` |
| Railway | `{ spec, workspaceId?, projectId?, environmentId? }` | `{ projectId, environmentId }` |
| Firecracker | `{ spec }` | `{}` |

### Archive hosting services

`ArchiveHostingServices`, implemented by Railway and Render: `fetchWorkspaces`,
`provisionDatabase`, `fetchDatabaseReadiness`, `provisionService`, `fetchServiceReadiness`,
`fetchServiceFailureStatus`, `deployImage`, `restoreImage`, `fetchImageDeployStatus`,
`destroyService`. A deployment the provider reports as failed is
`ApiError('provider_deploy_failed')` with the provider's status in `detail`.

## Railway (`src/railway/`)

GraphQL over `RAILWAY_API_URL`; every operation declares `response: 'graphql'` and reads Railway's
errors with `railwayGraphqlErrorCode`.

| Root field | Key | What it does |
| --- | --- | --- |
| `apiToken.workspaces` | `workspaces.list` | The workspaces a workspace or account API token reaches. |
| `me.workspaces` | `userWorkspaces.list` | The workspaces a user token (`railway login`) belongs to; `apiToken` refuses a user token with "Not Authorized". |
| `projects` | `projects.list` | One page of a workspace's projects with their environments. |
| `projectCreate` | `projects.create` | Create a project with a default environment. |
| `projectScheduleDelete` | `projects.scheduleDelete` | Schedule a project for deletion. |
| `project.environments` | `environments.list` | One page of a project's environments. |
| `environmentCreate` | `environments.create` | Create an environment, duplicating `sourceEnvironmentId` when given (`railway environment new --duplicate`). |
| `environmentRename` | `environments.rename` | Rename an environment. |
| `environmentDelete` | `environments.delete` | Delete an environment; an answer of `false` is `provider_temporarily_unavailable`. |
| `environment.config` | `environments.readConfig` | An environment's serialized config (variables left encrypted) and its count of staged, unmerged changes. |
| `environmentPatchCommit` | `environments.commitPatch` | Apply a config patch to an environment and commit it, with an optional commit message. |
| `project.services` | `services.list` | One page of a project's services. |
| `serviceCreate` | `services.create` | Create a service in an environment. |
| `service` | `services.read` | A service's project. |
| `serviceUpdate` | `services.rename` | Rename a service. |
| `serviceDelete` | `services.delete` | Delete a service. |
| `serviceInstance` | `serviceInstances.read` | Latest deployment, domains, source repo and image, and pre-deploy command (a list; a single stored string becomes one entry, none is empty) of a service in an environment. |
| `serviceInstanceUpdate` | `serviceInstances.update` | Change a service instance's source, healthcheck, root directory, build, start or pre-deploy commands, or sleep. |
| `serviceInstanceDeployV2` | `serviceInstances.deploy` | Deploy, optionally pinned to a `commitSha`; answers the deployment id. |
| `serviceInstanceDeploy` | `serviceInstances.deployLatestCommit` | Deploy the connected repository's latest commit. |
| `deploymentTriggers` | `deploymentTriggers.list` | One page of a service's deploy triggers, each with its repository, branch and provider (`github`). |
| `deploymentTriggerCreate` | `deploymentTriggers.create` | Create a GitHub deploy trigger for a branch. |
| `deployment` | `deployments.read` | A deployment's status. |
| `deploymentStop` | `deployments.stop` | Stop a deployment. |
| `project.volumes` | `volumes.list` | One page of a project's volumes. |
| `environment.volumeInstances` | `volumeInstances.list` | One page of an environment's volume mounts: service, mount path, `deletedAt` and the volume's id and name. |
| `volumeCreate` | `volumes.create` | Mount a new volume on a service. |
| `volumeUpdate` | `volumes.rename` | Rename a volume. |
| `variables` | `variables.read` | A service instance's variables, rendered (references resolved) unless `unrendered: true`. |
| `variableCollectionUpsert` | `variables.upsert` | Upsert variables, skipping the deploy by default. |
| `serviceDomainCreate` | `serviceDomains.create` | Create a service domain on an optional port. |
| `project.buckets` | `buckets.list` | One page of a project's S3-compatible buckets. |
| `bucketCreate` | `buckets.create` | Create a bucket. |
| `template` | `templates.read` | A template by code (`postgres`, `redis`, …) with its serialized config. |
| `templateDeployV2` | `templates.deploy` | Deploy a template's serialized config into a project environment; answers the workflow id. |
| `workflowStatus` | `workflows.read` | A workflow's status (`Running`, `NotFound`, `Complete`, `Error`) and error. |
| `bucketS3Credentials` | `bucketCredentials.read` | A bucket's S3 credentials, from the one set Railway lists; an empty list is `provider_temporarily_unavailable` until Railway has made them, more than one set is `conflict`. |

| Verb | Name | What it does |
| --- | --- | --- |
| read | `railwayGraphqlErrorCode` | Read an api-client error code out of one Railway GraphQL error: a throttling or bad-token message first (Railway sends those as `BAD_USER_INPUT`), then `extensions.code`, then the message. |
| fetch | `fetchRailwayProjectByName` | Walk a workspace's projects for the one with a name. |
| ensure | `ensureRailwayProject` | Keep the ids given, find the production environment of a known project, or adopt or create a project by name and return its production environment. |
| ensure | `ensureRailwayService` | Find a project's service by name or create it. |
| ensure | `ensureRailwayVolume` | Mount a volume at a path unless the service already has one there that is not deleted. |
| fetch | `fetchRailwayServiceVolume` | Walk an environment's volume mounts for the one volume attached to a service, skipping deleted mounts; `null` when there is none, `conflict` when there are two. |
| ensure | `ensureRailwayServiceDomain` | Keep a service's first domain or create one. |
| ensure | `ensureRailwayBucket` | Find a project's bucket by name or create it. |
| ensure | `ensureRailwayBucketInstance` | Read an environment's config; keep a bucket's instance there, or commit a patch creating it (`region` defaults to `RAILWAY_BUCKET_INSTANCE_REGION`). A deleted instance, or staged changes in the environment, is `conflict`. |
| fetch | `fetchRailwayCliToken` | Read the login a `railway login` stored in `~/.railway/config.json` (the OAuth `accessToken`, else a legacy `token`). When the access token expires within a minute, run `railway whoami --json` so the CLI refreshes it under its own lock, then read it again; Railway rotates the refresh token on each use and revokes the login on reuse, so infra never spends it. |
| ensure | `ensureRailwayDatabase` | Find a project's service by name, or add a database (`postgres`, `mysql`, `redis`, `mongo`) the way `railway add -d` does: read Railway's template, fill each variable from `variables` or its default (a required one with neither is `invalid_request`), deploy it into the environment, wait for the workflow, and name the one new service. No new service is `provider_failed`, more than one is `conflict`. |
| wait | `waitForRailwayWorkflow` | Read a workflow every `intervalMs` (2 s), through `NotFound` and `Running`, until `Complete`, for at most `waitMs` (5 min); `Error` is `provider_deploy_failed` with Railway's error in `detail`, the deadline `provider_temporarily_unavailable` with `providerStatus` 408. |
| fetch | `fetchAllRailwayNodes` | Walk every page of a Railway connection (`first`/`after`, 100 a page) through one page operation and return its nodes. |
| connect | `connectRailwayServiceToGitHub` | Point a service instance at a repository and add the branch's deploy trigger unless it exists. |

Services and constants: `RAILWAY_API_URL`, `RAILWAY_DATABASE_SERVICE`, `RAILWAY_ARCHIVE_SERVICE`,
`RAILWAY_BUCKET_INSTANCE_REGION` (the default region of a new bucket instance, San Jose),
`railwayOperations`, `railwayInfrastructureResourceServices`, `railwayArchiveHostingServices`.

## Render (`src/render/`)

REST over `RENDER_API_URL`. A list operation answers `{ items, nextCursor }`.

| Key | Request | What it does |
| --- | --- | --- |
| `owners.list` | `GET owners` | One page of the workspaces the token reaches. |
| `postgres.list` | `GET postgres` | One page of Postgres instances, by name and owner. |
| `postgres.create` | `POST postgres` | Create a Postgres instance. |
| `postgres.read` | `GET postgres/:postgresId` | A Postgres instance and its status. |
| `postgres.readConnectionInfo` | `GET postgres/:postgresId/connection-info` | Its internal connection string. |
| `postgres.delete` | `DELETE postgres/:postgresId` | Delete it. |
| `services.list` | `GET services` | One page of services, by name and owner. |
| `services.create` | `POST services` | Create an image-backed web service or background worker. |
| `services.read` | `GET services/:serviceId` | A service. |
| `services.update` | `PATCH services/:serviceId` | Change a service's image. |
| `services.suspend` | `POST services/:serviceId/suspend` | Suspend it. |
| `services.resume` | `POST services/:serviceId/resume` | Resume it. |
| `services.delete` | `DELETE services/:serviceId` | Delete it. |
| `deploys.list` | `GET services/:serviceId/deploys` | One page of a service's deploys, newest first. |
| `deploys.create` | `POST services/:serviceId/deploys` | Deploy an image. |
| `deploys.read` | `GET services/:serviceId/deploys/:deployId` | A deploy's status. |

| Verb | Name | What it does |
| --- | --- | --- |
| read | `renderPlanForMemoryMb` | The smallest Render plan tier (`starter` through `pro_ultra`) that fits a memory size. |

Services and constants: `RENDER_API_URL`, `RENDER_REGION`, `RENDER_DATABASE_PLAN`,
`RENDER_SERVICE_PLAN`, `RENDER_PLAN_TIERS`, `RENDER_FAILED_DEPLOY_STATUSES`,
`RENDER_ENDED_DEPLOY_STATUSES`, `renderOperations`, `renderInfrastructureResourceServices`,
`renderArchiveHostingServices`.

## Fly.io Machines (`src/fly/`)

REST over `FLY_MACHINES_API_URL`.

| Verb | Name | What it does |
| --- | --- | --- |
| ensure | `ensureFlyVolume` | Under the caller’s app lock, reuse one matching detached encrypted volume or create it. Reject ambiguity and incompatible storage. |
| ensure | `ensureFlyApp` | Read an app by name (`apps.read`); create it with `orgSlug` and optional custom 6PN `network` when missing, recover concurrent 409/422 creation races, and refuse (`ApiError('conflict')`) an existing app whose org or network differs. |

| Key | Request | What it does |
| --- | --- | --- |
| `apps.list` | `GET apps?org_slug=:orgSlug` | An organization's Fly Apps. |
| `apps.read` | `GET apps/:appName` | A Fly App (`null` when missing). |
| `apps.create` | `POST apps` | Create a Fly App in an organization, optionally on an isolated custom 6PN `network`. |
| `apps.destroy` | `DELETE apps/:appName` | Destroy a Fly App, with `force` if asked. |
| `volumes.list` | `GET apps/:appName/volumes` | List volumes in one app. |
| `volumes.create` | `POST apps/:appName/volumes` | Create an encrypted data volume. |
| `machines.list` | `GET apps/:appName/machines` | An app's Machines. |
| `machines.read` | `GET apps/:appName/machines/:machineId` | A Machine with its config and event timeline. |
| `machines.create` | `POST apps/:appName/machines` | Create a Machine from its config (guest, mounts, services, checks, metadata). |
| `machines.suspend` | `POST apps/:appName/machines/:machineId/suspend` | Suspend it to a memory snapshot. |
| `machines.start` | `POST apps/:appName/machines/:machineId/start` | Start it. |
| `machines.wait` | `GET apps/:appName/machines/:machineId/wait` | Wait for a state, up to a timeout of at most 60 seconds. |
| `machines.destroy` | `DELETE apps/:appName/machines/:machineId` | Destroy it, with `force` if asked. |

Services and constants: `FLY_MACHINES_API_URL`, `FLY_SUSPEND_MAX_MEMORY_MB` (suspend refuses a
Machine above it), `flyOperations`, `flyInfrastructureResourceServices`.

## Firecracker (`src/firecracker/`)

The VMM's control API, over a Unix socket (the client `{ baseUrl: FIRECRACKER_DEFAULT_BASE_URL, send: makeUnixSocketSend(socketPath) }`) or an HTTP URL. Drive and
interface ids must match `/^[A-Za-z0-9._-]+$/` without a dot pair.

| Key | Request | What it does |
| --- | --- | --- |
| `instance.read` | `GET /` | The instance id, state and VMM version. |
| `machineConfig.set` | `PUT machine-config` | vCPUs, memory, SMT and dirty-page tracking. |
| `bootSource.set` | `PUT boot-source` | Kernel image and boot arguments. |
| `drives.set` | `PUT drives/:driveId` | Attach a drive. |
| `networkInterfaces.set` | `PUT network-interfaces/:ifaceId` | Attach a network interface. |
| `actions.run` | `PUT actions` | `InstanceStart`, `SendCtrlAltDel` or `FlushMetrics`. |
| `vm.setState` | `PATCH vm` | Pause or resume. |
| `snapshots.create` | `PUT snapshot/create` | Write a full or diff snapshot. |
| `snapshots.load` | `PUT snapshot/load` | Restore from a snapshot, resuming if asked. |

Services and constants: `FIRECRACKER_DEFAULT_BASE_URL`, `firecrackerOperations`,
`firecrackerInfrastructureResourceServices`.

## Infrastructure resource lifecycle, staggered wakes, and cost projection (`src/lifecycle/`)

Pure functions with no I/O. Bad input throws `RangeError`.

| Verb | Name | What it does |
| --- | --- | --- |
| read | `defaultInfrastructureResourceLifecyclePolicy` | The default lifecycle and wind-down policy for a generic `InfrastructureResourceClass` (`warm-interactive`, `warm-pool`, `batch-worker`, `ephemeral-session`, `always-on`). |
| evaluate | `evaluateInfrastructureResourceLifecycle` | Decide the next lifecycle action (`none`, `prewarm`, `drain`, `suspend`, `terminate`, `recycle`) from an infrastructure resource snapshot, timestamp, and policy. |
| plan | `planStaggeredWakes` | Deduplicate and partition concurrent wake requests into immediate launches and spaced, deferred launches so wakes never stampede. |
| project | `projectHostingMonthlyCost` | Project raw provider cost and marked-up monthly hosting price from active and suspended hours, memory, vCPUs, and rootfs size. |

Constants: `INFRASTRUCTURE_RESOURCE_LIFECYCLE_STATES`, `INFRASTRUCTURE_RESOURCE_CLASSES`, `HOSTING_PRICING_RATES`.

Two state lists, not one: `InfrastructureResourceLifecycleState` tracks where a host or orchestrator holds a resource in its own lifecycle (eleven states from `provisioning` through `destroyed`, `failed`, and `orphaned`); `InfrastructureResourceRuntimeState` is what a provider reports the resource doing right now, normalized from its raw `providerState`.

## Vercel, PlanetScale, Cloudflare, Infisical and Resend (`src/vercel/`, `src/planetscale/`, `src/cloudflare/`, `src/infisical/`, `src/resend/`)

These five providers are built on `@inixiative/api-client` operations. Each HTTP call
is one operation, made with `makeApiOperation`, called `(client, input, options?)`, and filed by its
key in the provider's `<provider>Operations` registry (`defineApiOperations`). A function that runs
several of one provider's operations in order is a service (`src/<provider>/services/`); services are
never registered as operations. Every failure is an `ApiError`. The client for Vercel, Cloudflare,
Infisical and Resend is `makeBearerClient({ baseUrl: <PROVIDER>_API_URL, token, send? })`;
PlanetScale has `makePlanetScaleClient` for its `<id>:<token>` service tokens. Every operation declares its provider's
`readError`, so a failed answer keeps what the provider said in `detail` and its status in
`providerStatus`; the cases a caller branches on get their own code: `vercel_custom_environment_limit`
(the Hobby plan's custom environment limit), `github_not_installed` and
`github_login_connection_required` (linking a repository), and `provider_temporarily_unavailable`
for a PlanetScale branch still starting (or a wait for one that ran out, `providerStatus` 408). A sync that exists with other settings is `conflict`; a CLI
that is not installed is `cli_not_installed`. A read that may find nothing (`projects.read` on
Vercel, `pagesProjects.read`, PlanetScale `databases.read` and `branches.read`) answers `null` on a
404 instead of throwing. Vercel `deployments.create` and PlanetScale `databases.create` and
`branches.create` declare a 30-second `timeoutMs`. Where a
provider's only credential on a developer machine is a logged-in CLI, a `fetch<Provider>CliToken`
function is the token source; reading a CLI's stored login is not an API call, so it is not an
operation.

### Vercel (`src/vercel/`)

| Verb | Name | What it does |
| --- | --- | --- |
| fetch | `fetchVercelCliToken` | Read the token a logged-in Vercel CLI stored in `com.vercel.cli/auth.json` (or a given global config directory). |
| ensure | `ensureVercelProject` | Read a project by name; create it when the read answers `null`. |

| Key | Request |
| --- | --- |
| `teams.list` | GET v2/teams |
| `projects.read` | GET v9/projects/:idOrName with its `accountId` and `link.productionBranch` (`null` when missing) |
| `projects.create` | POST v11/projects (optionally connected to a GitHub repository) |
| `projects.update` | PATCH v9/projects/:idOrName |
| `projects.link` | POST v9/projects/:idOrName/link (the call `vercel git connect` makes; `github_not_installed`, `github_login_connection_required`) |
| `customEnvironments.create` | POST v9/projects/:idOrName/custom-environments (`vercel_custom_environment_limit`) |
| `gitNamespaces.list` | GET v1/integrations/git-namespaces |
| `envVars.create` | POST v10/projects/:idOrName/env (upsert when asked) |
| `deployments.create` | POST v13/deployments from a GitHub ref |
| `deployments.read` | GET v13/deployments/:idOrUrl: `readyState`, `url`, `projectId`, `ownerId`, `target`, `aliasAssigned`, `aliasError` and `gitSourceSha` |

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
| wait | `waitForPlanetScaleBranchReady` | Read a branch until it reports `ready`, every `intervalMs` (3 s), for at most `waitMs` (5 min); then `ApiError('provider_temporarily_unavailable')` with `providerStatus` 408. A missing branch is `provider_not_found`. |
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
| ensure | `ensureCloudflarePagesProject` | Read a Pages project; create it from its GitHub repository when the read answers `null`. |

| Key | Request |
| --- | --- |
| `accounts.list` | GET accounts |
| `tokens.verify` | GET user/tokens/verify |
| `pagesProjects.read` | GET accounts/:accountId/pages/projects/:projectName (`null` when missing) |
| `pagesProjects.create` | POST accounts/:accountId/pages/projects |
| `pagesProjects.update` | PATCH accounts/:accountId/pages/projects/:projectName (production branch, deployment env vars) |

An answer whose envelope says `success: false` is `ApiError('provider_failed')` with Cloudflare's first error message as `detail`.

Constants and registries: `CLOUDFLARE_API_URL`, `cloudflareOperations`.

### Infisical (`src/infisical/`)

| Verb | Name | What it does |
| --- | --- | --- |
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
| `secrets.list` | GET v4/secrets: values, references expanded, imports included unless `includeImports: false` (what `infisical secrets` prints); answers `{ secrets, imports }` |
| `secrets.read` | GET v4/secrets/:secretName |
| `secrets.set` | PATCH v4/secrets/batch with mode upsert |
| `railwayConnections.list` | GET v1/app-connections/railway |
| `railwayConnections.create` | POST v1/app-connections/railway |
| `vercelConnections.list` | GET v1/app-connections/vercel |
| `vercelConnections.create` | POST v1/app-connections/vercel |
| `railwaySyncs.list` | GET v1/secret-syncs/railway |
| `railwaySyncs.create` | POST v1/secret-syncs/railway |
| `vercelSyncs.list` | GET v1/secret-syncs/vercel, each sync with its connection, `isAutoSyncEnabled`, `syncStatus` and `lastSyncedAt` |
| `vercelSyncs.create` | POST v1/secret-syncs/vercel |
| `vercelSyncs.delete` | DELETE v1/secret-syncs/vercel/:syncId |

Constants and registries: `INFISICAL_API_URL`, `infisicalOperations`.

### Resend (`src/resend/`)

| Verb | Name | What it does |
| --- | --- | --- |
| ensure | `ensureResendDomain` | List domains; read the named one with its DNS records, or register it when it is missing. |

| Key | Request |
| --- | --- |
| `domains.create` | POST domains |
| `domains.list` | GET domains |
| `domains.read` | GET domains/:domainId |
| `domains.verify` | POST domains/:domainId/verify |

Constants and registries: `RESEND_API_URL`, `resendOperations`.

## Exported Types

`ImplementedInfraProvider`, `PlannedInfraProvider`, `ArchiveHostingProvider`, `InfraProviderId`,
`InfraIsolationKind`, `InfraBillingUnit`, `InfraProviderDescriptor`,
`InfrastructureResourceCpuKind`, `InfrastructureResourceVolumeSpec`,
`InfrastructureResourcePortSpec`, `InfrastructureResourceNetworkInterfaceSpec`,
`InfrastructureResourceSpec`, `InfrastructureResourceHandle`, `InfrastructureResourceRuntimeState`,
`InfrastructureResourceStatus`, `InfrastructureResourceUsage`, `InfrastructureResourceServices`,
`ArchiveDeploymentIds`, `ArchiveDeployment`, `HostingWorkspace`, `ImageDeployStatus`,
`ArchiveHostingServices`, `RailwayNamedResource`, `RailwayProjectSummary`,
`RailwayServiceInstanceInfo`, `RailwayBucketCredentials`,
`RenderPlanId`, `RenderPlanTier`, `FlyApp`, `InfrastructureResourceLifecycleState`,
`InfrastructureResourceClass`, `WarmRetentionMode`, `WorkingHoursSchedule`,
`InfrastructureResourceIdleAction`, `InfrastructureResourceLifecyclePolicy`,
`InfrastructureResourceLifecyclePolicyOptions`, `InfrastructureResourceLifecycleSnapshot`,
`InfrastructureResourceLifecycleAction`, `InfrastructureResourceLifecycleDecision`,
`StaggeredWakeRequest`, `StaggeredWakeOptions`, `DeferredWakeReason`, `DeferredWake`,
`StaggeredWakePlan`, `HostingCostProjectionInput`, `HostingCostProjection`,
`ReadyWaitOptions`, `VercelTeam`, `VercelProject`, `VercelDeployment`, `VercelGitNamespace`,
`VercelEnvironmentTarget`, `PlanetScaleOrganization`, `PlanetScaleRegion`, `PlanetScaleDatabase`,
`PlanetScaleBranch`, `PlanetScalePassword`, `PlanetScaleRole`, `PlanetScaleServiceToken`,
`CloudflareAccount`, `CloudflarePagesProject`, `CloudflarePagesEnvVars`, `InfisicalOrganization`,
`InfisicalProject`, `InfisicalEnvironment`, `InfisicalSecret`, `InfisicalFolder`, `InfisicalSecretImport`,
`InfisicalAppConnection`, `InfisicalRailwaySync`, `InfisicalVercelSync`, `ResendDomain`.
