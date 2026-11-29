# Verbs

Every operation `@inixiative/infra` performs has one verb, one public name per resource it acts on,
and one implementation. `tests/verbs.test.ts` enforces that every exported symbol across all six
entry points (`src/index.ts`, `src/railway/index.ts`, `src/render/index.ts`, `src/fly/index.ts`,
`src/firecracker/index.ts`, `src/lifecycle/index.ts`) is documented here, no stale symbols remain
in this file, no public export uses the banned `get*` prefix (`R-2026-11-17-07`), and every file
outside `lifecycle/` holds one named export.

The call shape is `@inixiative/api-client`'s (`R-2026-11-29-02`): an **operation** is one request,
called `(client, input, options?)`; a **service** is a function that runs several operations in
order, with the same `(client, input, options?)` shape. Operations are reached through each
provider's `<provider>Operations`, keyed by their catalog key. Services are never operations, never
granted and never registered as one. A failed call throws `ApiError` from `@inixiative/api-client`.

### Telling a retryable failure from a terminal one

| `ApiError` | What failed | Retry? |
| --- | --- | --- |
| `provider_unreachable` | The provider could not be reached, timed out or redirected | Yes |
| `provider_rate_limited`, `retryAfterMs` when given | The provider throttled the call | Yes, after `retryAfterMs` |
| `provider_temporarily_unavailable` | The provider answered that it cannot do it yet: a Railway internal or unexplained GraphQL error, a Railway mutation that answered `false`, Railway bucket credentials not made yet, a Fly `wait` that ran out of time (`providerStatus` 408) | Yes |
| `provider_failed`, `providerStatus` 500–599 | The provider failed (HTTP 5xx) | Yes |
| `provider_failed`, `providerStatus` 400–499; 401, 403 and 404 have their own codes | The provider refused the call (any other 4xx) | No |
| its mapped code (`railwayGraphqlErrorCode`), `providerStatus` null | A Railway GraphQL error with no HTTP failure | Only for `provider_rate_limited` |
| `provider_deploy_failed`, the provider's status in `detail` (`CRASHED`, `build_failed`, …) | A deploy the provider reports as failed | No |
| `invalid_request` | Infra refused the input before any request | No |

So a provider failure is retryable when its code is `provider_unreachable`, `provider_rate_limited`
or `provider_temporarily_unavailable`, or it is `provider_failed` with a `providerStatus` of 500 or
more. A failed Fly or Render answer keeps the provider's own error message in `detail`; api-client
redacts any credential the auth strategy added.

A body that is not JSON, or a GraphQL answer with no `data`, is `provider_invalid_response`, and it
is terminal: api-client reads it before any operation runs.

`machines.create` (Fly), `services.create` (Render), `projects.create`, `services.create` and
`serviceInstances.deploy` (Railway), and `snapshots.create` and `snapshots.load` (Firecracker)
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
| `apiToken.workspaces` | `workspaces.list` | The workspaces the token reaches. |
| `projects` | `projects.list` | One page of a workspace's projects with their environments. |
| `projectCreate` | `projects.create` | Create a project with a default environment. |
| `projectScheduleDelete` | `projects.scheduleDelete` | Schedule a project for deletion. |
| `project.environments` | `environments.list` | One page of a project's environments. |
| `environmentRename` | `environments.rename` | Rename an environment. |
| `project.services` | `services.list` | One page of a project's services. |
| `serviceCreate` | `services.create` | Create a service in an environment. |
| `service` | `services.read` | A service's project. |
| `serviceUpdate` | `services.rename` | Rename a service. |
| `serviceDelete` | `services.delete` | Delete a service. |
| `serviceInstance` | `serviceInstances.read` | Latest deployment, domains and source repo of a service in an environment. |
| `serviceInstanceUpdate` | `serviceInstances.update` | Change a service instance's source, healthcheck, root directory or commands. |
| `serviceInstanceDeployV2` | `serviceInstances.deploy` | Deploy, optionally pinned to a `commitSha`; answers the deployment id. |
| `serviceInstanceDeploy` | `serviceInstances.deployLatestCommit` | Deploy the connected repository's latest commit. |
| `deploymentTriggers` | `deploymentTriggers.list` | One page of a service's deploy triggers. |
| `deploymentTriggerCreate` | `deploymentTriggers.create` | Create a GitHub deploy trigger for a branch. |
| `deployment` | `deployments.read` | A deployment's status. |
| `deploymentStop` | `deployments.stop` | Stop a deployment. |
| `project.volumes` | `volumes.list` | One page of a project's volumes. |
| `environment.volumeInstances` | `volumeInstances.list` | One page of an environment's volume mounts. |
| `volumeCreate` | `volumes.create` | Mount a new volume on a service. |
| `volumeUpdate` | `volumes.rename` | Rename a volume. |
| `variables` | `variables.read` | A service instance's unrendered variables. |
| `variableCollectionUpsert` | `variables.upsert` | Upsert variables, skipping the deploy by default. |
| `serviceDomainCreate` | `serviceDomains.create` | Create a service domain on an optional port. |
| `project.buckets` | `buckets.list` | One page of a project's S3-compatible buckets. |
| `bucketCreate` | `buckets.create` | Create a bucket. |
| `bucketS3Credentials` | `bucketCredentials.read` | A bucket's S3 credentials; `provider_temporarily_unavailable` until Railway has made them. |

| Verb | Name | What it does |
| --- | --- | --- |
| read | `railwayGraphqlErrorCode` | Read an api-client error code out of one Railway GraphQL error: a throttling or bad-token message first (Railway sends those as `BAD_USER_INPUT`), then `extensions.code`, then the message. |
| fetch | `fetchRailwayProjectByName` | Walk a workspace's projects for the one with a name. |
| ensure | `ensureRailwayProject` | Keep the ids given, find the production environment of a known project, or adopt or create a project by name and return its production environment. |
| ensure | `ensureRailwayService` | Find a project's service by name or create it. |
| ensure | `ensureRailwayVolume` | Mount a volume at a path unless the service already has one there. |
| ensure | `ensureRailwayServiceDomain` | Keep a service's first domain or create one. |
| ensure | `ensureRailwayBucket` | Find a project's bucket by name or create it. |
| connect | `connectRailwayServiceToGitHub` | Point a service instance at a repository and add the branch's deploy trigger unless it exists. |

Services and constants: `RAILWAY_API_URL`, `RAILWAY_DATABASE_SERVICE`, `RAILWAY_ARCHIVE_SERVICE`,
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

| Key | Request | What it does |
| --- | --- | --- |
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

Two state lists, not one: `InfrastructureResourceLifecycleState` is where Kingdom holds a resource in its own lifecycle (the same eleven values as Kingdom's `InfrastructureResourceState` column); `InfrastructureResourceRuntimeState` is what a provider reports the resource doing right now, normalized from its raw `providerState`.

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
`RenderPlanId`, `RenderPlanTier`, `InfrastructureResourceLifecycleState`,
`InfrastructureResourceClass`, `WarmRetentionMode`, `WorkingHoursSchedule`,
`InfrastructureResourceIdleAction`, `InfrastructureResourceLifecyclePolicy`,
`InfrastructureResourceLifecyclePolicyOptions`, `InfrastructureResourceLifecycleSnapshot`,
`InfrastructureResourceLifecycleAction`, `InfrastructureResourceLifecycleDecision`,
`StaggeredWakeRequest`, `StaggeredWakeOptions`, `DeferredWakeReason`, `DeferredWake`,
`StaggeredWakePlan`, `HostingCostProjectionInput`, `HostingCostProjection`.
