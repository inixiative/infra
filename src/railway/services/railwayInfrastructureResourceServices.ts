import type {
  InfrastructureResourceServices,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { destroyRailwayInfrastructureResource } from './destroyRailwayInfrastructureResource.ts';
import { fetchRailwayInfrastructureResourceStatus } from './fetchRailwayInfrastructureResourceStatus.ts';
import { fetchRailwayInfrastructureResources } from './fetchRailwayInfrastructureResources.ts';
import { fetchRailwayInfrastructureResourceUsage } from './fetchRailwayInfrastructureResourceUsage.ts';
import { provisionRailwayInfrastructureResource } from './provisionRailwayInfrastructureResource.ts';
import { suspendRailwayInfrastructureResource } from './suspendRailwayInfrastructureResource.ts';
import { wakeRailwayInfrastructureResource } from './wakeRailwayInfrastructureResource.ts';

export const railwayInfrastructureResourceServices = {
  provisionInfrastructureResource: provisionRailwayInfrastructureResource,
  suspendInfrastructureResource: suspendRailwayInfrastructureResource,
  wakeInfrastructureResource: wakeRailwayInfrastructureResource,
  fetchInfrastructureResourceStatus: fetchRailwayInfrastructureResourceStatus,
  fetchInfrastructureResources: fetchRailwayInfrastructureResources,
  fetchInfrastructureResourceUsage: fetchRailwayInfrastructureResourceUsage,
  destroyInfrastructureResource: destroyRailwayInfrastructureResource,
} satisfies InfrastructureResourceServices<
  {
    readonly spec: InfrastructureResourceSpec;
    readonly workspaceId?: string;
    readonly projectId?: string;
    readonly environmentId?: string;
  },
  { readonly projectId: string; readonly environmentId: string }
>;
