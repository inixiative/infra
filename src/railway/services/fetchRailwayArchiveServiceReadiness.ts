import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { railwayCrashedDeploymentStatuses } from '../railwayCrashedDeploymentStatuses.ts';
import { railwayLiveDeploymentStatuses } from '../railwayLiveDeploymentStatuses.ts';
import { fetchRailwayArchiveServiceInstance } from './fetchRailwayArchiveServiceInstance.ts';

export const fetchRailwayArchiveServiceReadiness = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<boolean> => {
  const status = (await fetchRailwayArchiveServiceInstance(client, deployment, options))
    .latestDeployment?.status;
  if (!status) return false;
  if (railwayCrashedDeploymentStatuses.has(status))
    throw new ApiError('provider_deploy_failed', 502, null, status);
  return railwayLiveDeploymentStatuses.has(status);
};
