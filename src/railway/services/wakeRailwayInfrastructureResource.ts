import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { deployRailwayServiceInstance } from '../operations/deployRailwayServiceInstance.ts';

export const wakeRailwayInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  const deploymentId = await deployRailwayServiceInstance(
    client,
    { serviceId: handle.externalId, environmentId: handle.environmentId ?? '' },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return { ...handle, metadata: { ...handle.metadata, deploymentId } };
};
