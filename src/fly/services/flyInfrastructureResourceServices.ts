import type {
  InfrastructureResourceServices,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { destroyFlyInfrastructureResource } from './destroyFlyInfrastructureResource.ts';
import { fetchFlyInfrastructureResourceStatus } from './fetchFlyInfrastructureResourceStatus.ts';
import { fetchFlyInfrastructureResources } from './fetchFlyInfrastructureResources.ts';
import { fetchFlyInfrastructureResourceUsage } from './fetchFlyInfrastructureResourceUsage.ts';
import { provisionFlyInfrastructureResource } from './provisionFlyInfrastructureResource.ts';
import { suspendFlyInfrastructureResource } from './suspendFlyInfrastructureResource.ts';
import { wakeFlyInfrastructureResource } from './wakeFlyInfrastructureResource.ts';

export const flyInfrastructureResourceServices = {
  provisionInfrastructureResource: provisionFlyInfrastructureResource,
  suspendInfrastructureResource: suspendFlyInfrastructureResource,
  wakeInfrastructureResource: wakeFlyInfrastructureResource,
  fetchInfrastructureResourceStatus: fetchFlyInfrastructureResourceStatus,
  fetchInfrastructureResources: fetchFlyInfrastructureResources,
  fetchInfrastructureResourceUsage: fetchFlyInfrastructureResourceUsage,
  destroyInfrastructureResource: destroyFlyInfrastructureResource,
} satisfies InfrastructureResourceServices<
  { readonly appName: string; readonly spec: InfrastructureResourceSpec },
  { readonly appName: string }
>;
