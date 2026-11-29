import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceUsage,
} from '../../core/contracts.ts';
import { rootfsGbFromMetadata } from '../../core/rootfsGbFromMetadata.ts';
import { unmeteredInfrastructureResourceUsage } from '../../core/unmeteredInfrastructureResourceUsage.ts';
import { fetchFirecrackerInstance } from '../operations/fetchFirecrackerInstance.ts';

export const fetchFirecrackerInfrastructureResourceUsage = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceUsage> => {
  const instance = await fetchFirecrackerInstance(client, {}, options);
  return unmeteredInfrastructureResourceUsage(handle, {
    externalId: instance.id || handle.externalId,
    rootfsGb: rootfsGbFromMetadata(handle.metadata),
  });
};
