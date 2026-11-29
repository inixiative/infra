import type {
  InfrastructureResourceServices,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { destroyFirecrackerInfrastructureResource } from './destroyFirecrackerInfrastructureResource.ts';
import { fetchFirecrackerInfrastructureResourceStatus } from './fetchFirecrackerInfrastructureResourceStatus.ts';
import { fetchFirecrackerInfrastructureResources } from './fetchFirecrackerInfrastructureResources.ts';
import { fetchFirecrackerInfrastructureResourceUsage } from './fetchFirecrackerInfrastructureResourceUsage.ts';
import { provisionFirecrackerInfrastructureResource } from './provisionFirecrackerInfrastructureResource.ts';
import { suspendFirecrackerInfrastructureResource } from './suspendFirecrackerInfrastructureResource.ts';
import { wakeFirecrackerInfrastructureResource } from './wakeFirecrackerInfrastructureResource.ts';

export const firecrackerInfrastructureResourceServices = {
  provisionInfrastructureResource: provisionFirecrackerInfrastructureResource,
  suspendInfrastructureResource: suspendFirecrackerInfrastructureResource,
  wakeInfrastructureResource: wakeFirecrackerInfrastructureResource,
  fetchInfrastructureResourceStatus: fetchFirecrackerInfrastructureResourceStatus,
  fetchInfrastructureResources: fetchFirecrackerInfrastructureResources,
  fetchInfrastructureResourceUsage: fetchFirecrackerInfrastructureResourceUsage,
  destroyInfrastructureResource: destroyFirecrackerInfrastructureResource,
} satisfies InfrastructureResourceServices<
  { readonly spec: InfrastructureResourceSpec },
  Readonly<Record<never, never>>
>;
