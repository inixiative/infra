import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceStatus } from '../../core/contracts.ts';
import { fetchAllRenderItems } from '../fetchAllRenderItems.ts';
import { fetchRenderDeploysPage } from '../operations/fetchRenderDeploysPage.ts';
import { fetchRenderServicesPage } from '../operations/fetchRenderServicesPage.ts';
import { renderServiceStatus } from './renderServiceStatus.ts';

export const fetchRenderInfrastructureResources = async (
  client: ApiClient,
  { workspaceId }: { readonly workspaceId: string },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus[]> => {
  const services = await fetchAllRenderItems((page) =>
    fetchRenderServicesPage(client, { ...page, ownerId: workspaceId }, options),
  );
  const statuses: InfrastructureResourceStatus[] = [];
  for (const service of services) {
    const latestDeployStatus = (
      await fetchRenderDeploysPage(client, { serviceId: service.id, limit: 1 }, options)
    ).items[0]?.status;
    statuses.push(renderServiceStatus(service, latestDeployStatus));
  }
  return statuses;
};
