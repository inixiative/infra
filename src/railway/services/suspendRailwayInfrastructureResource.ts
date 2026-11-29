import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';
import { stopRailwayDeployment } from '../operations/stopRailwayDeployment.ts';

export const suspendRailwayInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  const environmentId = idOrThrow(handle.environmentId);
  const instance = await fetchRailwayServiceInstance(
    client,
    { serviceId: handle.externalId, environmentId },
    options,
  );
  const deploymentId = instance.latestDeployment?.id ?? handle.metadata?.deploymentId;
  if (!deploymentId) return handle;
  await stopRailwayDeployment(client, { deploymentId }, options);
  return { ...handle, metadata: { ...handle.metadata, deploymentId } };
};
