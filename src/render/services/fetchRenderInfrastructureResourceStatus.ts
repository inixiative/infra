import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import { fetchRenderService } from '../operations/fetchRenderService.ts';
import { fetchRenderLatestDeployStatus } from './fetchRenderLatestDeployStatus.ts';
import { renderServiceStatus } from './renderServiceStatus.ts';

export const fetchRenderInfrastructureResourceStatus = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus> => {
  const service = await fetchRenderService(client, { serviceId: handle.externalId }, options);
  const latestDeployStatus = await fetchRenderLatestDeployStatus(client, service.id, options);
  return renderServiceStatus(service, latestDeployStatus, handle);
};
