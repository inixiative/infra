import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ARCHIVE_HOSTING_PROVIDERS } from './archiveHostingProviders.ts';
import type { IMPLEMENTED_INFRA_PROVIDERS } from './implementedInfraProviders.ts';
import type { PLANNED_INFRA_PROVIDERS } from './plannedInfraProviders.ts';

export type ImplementedInfraProvider = (typeof IMPLEMENTED_INFRA_PROVIDERS)[number];
export type PlannedInfraProvider = (typeof PLANNED_INFRA_PROVIDERS)[number];
export type ArchiveHostingProvider = (typeof ARCHIVE_HOSTING_PROVIDERS)[number];
export type InfraProviderId = ImplementedInfraProvider | PlannedInfraProvider;

export type InfraIsolationKind = 'microvm' | 'container';

export type InfraBillingUnit =
  | 'active_utilization_second'
  | 'provisioned_second_with_suspend_storage'
  | 'flat_plan_month'
  | 'host_machine_month'
  | 'provisioned_vcpu_memory_second';

export type InfraProviderDescriptor = {
  readonly id: InfraProviderId;
  readonly name: string;
  readonly implemented: boolean;
  readonly supportsArchiveHosting: boolean;
  readonly supportsInfrastructureResourceServices: boolean;
  readonly isolation: InfraIsolationKind;
  readonly supportsSuspend: boolean;
  readonly suspendMaxMemoryMb?: number;
  readonly supportsByoAccount: boolean;
  readonly supportsManagedAccount: boolean;
  readonly billingUnit: InfraBillingUnit;
  readonly notes: string;
};

export type InfrastructureResourceCpuKind = 'shared' | 'performance';

export type InfrastructureResourceVolumeSpec = {
  readonly name: string;
  readonly mountPath: string;
  readonly sizeGb?: number;
  readonly volumeId?: string;
  readonly hostPath?: string;
};

export type InfrastructureResourcePortSpec = {
  readonly internalPort: number;
  readonly protocol?: 'tcp' | 'udp';
  readonly publicHttps?: boolean;
};

export type InfrastructureResourceNetworkInterfaceSpec = {
  readonly ifaceId: string;
  readonly hostDevName: string;
  readonly guestMac?: string;
};

export type InfrastructureResourceSpec = {
  readonly name: string;
  readonly image: string;
  readonly env?: Readonly<Record<string, string>>;
  readonly memoryMb: number;
  readonly cpuKind?: InfrastructureResourceCpuKind;
  readonly vcpus: number;
  readonly region?: string;
  readonly volume?: InfrastructureResourceVolumeSpec;
  readonly egressAllowlist?: readonly string[];
  readonly labels?: Readonly<Record<string, string>>;
  readonly port?: InfrastructureResourcePortSpec;
  readonly healthcheckPath?: string;
  readonly autoDestroy?: boolean;
  readonly kernelImagePath?: string;
  readonly bootArgs?: string;
  readonly snapshotPath?: string;
  readonly memFilePath?: string;
  readonly trackDirtyPages?: boolean;
  readonly networkInterface?: InfrastructureResourceNetworkInterfaceSpec;
};

export type InfrastructureResourceHandle = {
  readonly provider: ImplementedInfraProvider;
  readonly externalId: string;
  readonly name?: string;
  readonly region?: string;
  readonly url?: string;
  readonly memoryMb?: number;
  readonly vcpus?: number;
  readonly projectId?: string;
  readonly environmentId?: string;
  readonly appName?: string;
  readonly snapshotPath?: string;
  readonly memFilePath?: string;
  readonly metadata?: Readonly<Record<string, string>>;
};

export type InfrastructureResourceRuntimeState =
  | 'provisioning'
  | 'starting'
  | 'running'
  | 'suspending'
  | 'suspended'
  | 'stopping'
  | 'stopped'
  | 'destroying'
  | 'destroyed'
  | 'failed'
  | 'unknown';

export type InfrastructureResourceStatus = {
  readonly provider: ImplementedInfraProvider;
  readonly externalId: string;
  readonly name?: string;
  readonly state: InfrastructureResourceRuntimeState;
  readonly providerState: string;
  readonly region?: string;
  readonly url?: string;
  readonly memoryMb?: number;
  readonly vcpus?: number;
  readonly createdAt?: string;
  readonly updatedAt?: string;
  readonly labels?: Readonly<Record<string, string>>;
};

export type InfrastructureResourceUsage = {
  readonly provider: ImplementedInfraProvider;
  readonly externalId: string;
  readonly memoryMb: number;
  readonly vcpus: number;
  readonly activeSeconds: number;
  readonly suspendedSeconds: number;
  readonly rootfsGb: number;
  readonly metered: boolean;
  readonly windowStartIso: string;
  readonly windowEndIso: string;
};

type Service<Input, Output> = (
  client: ApiClient,
  input: Input,
  options?: ApiOperationOptions,
) => Promise<Output>;

export type InfrastructureResourceServices<ProvisionInput = never, ListInput = never> = {
  readonly provisionInfrastructureResource: Service<ProvisionInput, InfrastructureResourceHandle>;
  readonly suspendInfrastructureResource: Service<
    InfrastructureResourceHandle,
    InfrastructureResourceHandle
  >;
  readonly wakeInfrastructureResource: Service<
    InfrastructureResourceHandle,
    InfrastructureResourceHandle
  >;
  readonly fetchInfrastructureResourceStatus: Service<
    InfrastructureResourceHandle,
    InfrastructureResourceStatus
  >;
  readonly fetchInfrastructureResources: Service<ListInput, InfrastructureResourceStatus[]>;
  readonly fetchInfrastructureResourceUsage: Service<
    InfrastructureResourceHandle,
    InfrastructureResourceUsage
  >;
  readonly destroyInfrastructureResource: Service<InfrastructureResourceHandle, void>;
};

export type ArchiveDeploymentIds = {
  readonly projectId?: string;
  readonly environmentId?: string;
  readonly databaseServiceId?: string;
  readonly serviceId?: string;
  readonly databaseId?: string;
  readonly deploymentId?: string;
};

export type ArchiveDeployment = {
  readonly workspaceId: string;
  readonly name: string;
  readonly imageVersion: string;
  readonly archiveToken?: string;
  readonly ids: ArchiveDeploymentIds;
};

export type HostingWorkspace = {
  readonly id: string;
  readonly name: string;
};

export type ImageDeployStatus = 'deploying' | 'live' | 'failed';

export type ArchiveHostingServices = {
  readonly fetchWorkspaces: (
    client: ApiClient,
    options?: ApiOperationOptions,
  ) => Promise<HostingWorkspace[]>;
  readonly provisionDatabase: Service<ArchiveDeployment, ArchiveDeploymentIds>;
  readonly fetchDatabaseReadiness: Service<ArchiveDeployment, boolean>;
  readonly provisionService: Service<
    ArchiveDeployment,
    { readonly ids: ArchiveDeploymentIds; readonly url: string }
  >;
  readonly fetchServiceReadiness: Service<ArchiveDeployment, boolean>;
  readonly fetchServiceFailureStatus: Service<ArchiveDeployment, boolean>;
  readonly deployImage: Service<ArchiveDeployment, ArchiveDeploymentIds>;
  readonly restoreImage: Service<ArchiveDeployment, void>;
  readonly fetchImageDeployStatus: Service<ArchiveDeployment, ImageDeployStatus>;
  readonly destroyService: Service<ArchiveDeployment, void>;
};
