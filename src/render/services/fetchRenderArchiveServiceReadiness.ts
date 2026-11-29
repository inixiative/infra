import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRenderDeploysPage } from '../operations/fetchRenderDeploysPage.ts';
import { RENDER_FAILED_DEPLOY_STATUSES } from '../renderFailedDeployStatuses.ts';

export const fetchRenderArchiveServiceReadiness = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<boolean> => {
  const status = (
    await fetchRenderDeploysPage(
      client,
      { serviceId: deployment.ids.serviceId ?? '', limit: 1 },
      options,
    )
  ).items[0]?.status;
  if (!status) return false;
  if (RENDER_FAILED_DEPLOY_STATUSES.has(status))
    throw new ApiError('provider_deploy_failed', 502, null, status);
  return status === 'live';
};
