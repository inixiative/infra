import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { RENDER_FAILED_DEPLOY_STATUSES } from '../renderFailedDeployStatuses.ts';
import { fetchRenderLatestDeployStatus } from './fetchRenderLatestDeployStatus.ts';

export const fetchRenderArchiveServiceFailureStatus = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<boolean> => {
  const status = await fetchRenderLatestDeployStatus(
    client,
    idOrThrow(deployment.ids.serviceId),
    options,
  );
  return status !== undefined && RENDER_FAILED_DEPLOY_STATUSES.has(status);
};
