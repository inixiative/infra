import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRenderDeploysPage } from '../operations/fetchRenderDeploysPage.ts';
import { RENDER_FAILED_DEPLOY_STATUSES } from '../renderFailedDeployStatuses.ts';

export const fetchRenderArchiveServiceFailureStatus = async (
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
  return status !== undefined && RENDER_FAILED_DEPLOY_STATUSES.has(status);
};
