import type {
  InfrastructureResourceServices,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { destroyRenderInfrastructureResource } from './destroyRenderInfrastructureResource.ts';
import { fetchRenderInfrastructureResourceStatus } from './fetchRenderInfrastructureResourceStatus.ts';
import { fetchRenderInfrastructureResources } from './fetchRenderInfrastructureResources.ts';
import { fetchRenderInfrastructureResourceUsage } from './fetchRenderInfrastructureResourceUsage.ts';
import { provisionRenderInfrastructureResource } from './provisionRenderInfrastructureResource.ts';
import { suspendRenderInfrastructureResource } from './suspendRenderInfrastructureResource.ts';
import { wakeRenderInfrastructureResource } from './wakeRenderInfrastructureResource.ts';

export const renderInfrastructureResourceServices = {
  provisionInfrastructureResource: provisionRenderInfrastructureResource,
  suspendInfrastructureResource: suspendRenderInfrastructureResource,
  wakeInfrastructureResource: wakeRenderInfrastructureResource,
  fetchInfrastructureResourceStatus: fetchRenderInfrastructureResourceStatus,
  fetchInfrastructureResources: fetchRenderInfrastructureResources,
  fetchInfrastructureResourceUsage: fetchRenderInfrastructureResourceUsage,
  destroyInfrastructureResource: destroyRenderInfrastructureResource,
} satisfies InfrastructureResourceServices<
  { readonly workspaceId: string; readonly spec: InfrastructureResourceSpec },
  { readonly workspaceId: string }
>;
