import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { suspendRenderService } from '../operations/suspendRenderService.ts';

export const suspendRenderInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  await suspendRenderService(client, { serviceId: handle.externalId }, options);
  return handle;
};
