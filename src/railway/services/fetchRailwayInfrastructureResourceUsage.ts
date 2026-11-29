import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceUsage,
} from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { unmeteredInfrastructureResourceUsage } from '../../core/unmeteredInfrastructureResourceUsage.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';

export const fetchRailwayInfrastructureResourceUsage = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceUsage> => {
  await fetchRailwayServiceInstance(
    client,
    { serviceId: handle.externalId, environmentId: idOrThrow(handle.environmentId) },
    options,
  );
  return unmeteredInfrastructureResourceUsage(handle);
};
