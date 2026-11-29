import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { railwayCrashedDeploymentStatuses } from '../railwayCrashedDeploymentStatuses.ts';
import { fetchRailwayArchiveServiceInstance } from './fetchRailwayArchiveServiceInstance.ts';

export const fetchRailwayArchiveServiceFailureStatus = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<boolean> => {
  const status = (await fetchRailwayArchiveServiceInstance(client, deployment, options))
    .latestDeployment?.status;
  return status !== undefined && railwayCrashedDeploymentStatuses.has(status);
};
