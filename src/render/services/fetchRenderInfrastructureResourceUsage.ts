import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceUsage,
} from '../../core/contracts.ts';
import { unmeteredInfrastructureResourceUsage } from '../../core/unmeteredInfrastructureResourceUsage.ts';
import { fetchRenderService } from '../operations/fetchRenderService.ts';

export const fetchRenderInfrastructureResourceUsage = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceUsage> => {
  await fetchRenderService(client, { serviceId: handle.externalId }, options);
  return unmeteredInfrastructureResourceUsage(handle);
};
