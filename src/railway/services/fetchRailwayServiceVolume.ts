import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { fetchRailwayVolumeInstancesPage } from '../operations/fetchRailwayVolumeInstancesPage.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';

export const fetchRailwayServiceVolume = async (
  client: ApiClient,
  {
    projectId,
    environmentId,
    serviceId,
  }: { readonly projectId: string; readonly environmentId: string; readonly serviceId: string },
  options?: ApiOperationOptions,
): Promise<RailwayNamedResource | null> => {
  const instances = await fetchAllRailwayNodes((page) =>
    fetchRailwayVolumeInstancesPage(client, { ...page, projectId, environmentId }, options),
  );
  const attached = instances.filter(
    (instance) => instance.serviceId === serviceId && !instance.deletedAt,
  );
  if (attached.length > 1)
    throw new ApiError('conflict', 409, null, 'more than one volume is attached to the service');
  return attached[0]?.volume ?? null;
};
