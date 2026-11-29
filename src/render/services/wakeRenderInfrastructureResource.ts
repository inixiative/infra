import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { resumeRenderService } from '../operations/resumeRenderService.ts';

export const wakeRenderInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  await resumeRenderService(client, { serviceId: handle.externalId }, options);
  return handle;
};
