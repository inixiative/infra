import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import { fetchRenderDeploysPage } from '../operations/fetchRenderDeploysPage.ts';
import { fetchRenderService } from '../operations/fetchRenderService.ts';
import { renderServiceStatus } from './renderServiceStatus.ts';

export const fetchRenderInfrastructureResourceStatus = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus> => {
  const service = await fetchRenderService(client, { serviceId: handle.externalId }, options);
  const latestDeployStatus = (
    await fetchRenderDeploysPage(client, { serviceId: service.id, limit: 1 }, options)
  ).items[0]?.status;
  return renderServiceStatus(service, latestDeployStatus, handle);
};
