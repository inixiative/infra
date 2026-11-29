import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceStatus } from '../../core/contracts.ts';
import { fetchAllRenderItems } from '../fetchAllRenderItems.ts';
import { fetchRenderServicesPage } from '../operations/fetchRenderServicesPage.ts';
import { fetchRenderLatestDeployStatus } from './fetchRenderLatestDeployStatus.ts';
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
    const latestDeployStatus = await fetchRenderLatestDeployStatus(client, service.id, options);
    statuses.push(renderServiceStatus(service, latestDeployStatus));
  }
  return statuses;
};
