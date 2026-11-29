import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';
import { railwayServiceInstanceStatus } from './railwayServiceInstanceStatus.ts';

export const fetchRailwayInfrastructureResourceStatus = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus> => {
  const instance = await fetchRailwayServiceInstance(
    client,
    { serviceId: handle.externalId, environmentId: idOrThrow(handle.environmentId) },
    options,
  );
  return railwayServiceInstanceStatus(instance, handle);
};
