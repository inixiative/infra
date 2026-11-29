import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceStatus } from '../../core/contracts.ts';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';
import { fetchRailwayServicesPage } from '../operations/fetchRailwayServicesPage.ts';
import { railwayServiceInstanceStatus } from './railwayServiceInstanceStatus.ts';

export const fetchRailwayInfrastructureResources = async (
  client: ApiClient,
  { projectId, environmentId }: { readonly projectId: string; readonly environmentId: string },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus[]> => {
  const services = await fetchAllRailwayNodes((page) =>
    fetchRailwayServicesPage(client, { ...page, projectId }, options),
  );
  const statuses: InfrastructureResourceStatus[] = [];
  for (const service of services) {
    const instance = await fetchRailwayServiceInstance(
      client,
      { serviceId: service.id, environmentId },
      options,
    );
    statuses.push(
      railwayServiceInstanceStatus(instance, { externalId: service.id, name: service.name }),
    );
  }
  return statuses;
};
