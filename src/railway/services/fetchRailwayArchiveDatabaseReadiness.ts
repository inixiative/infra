import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';
import { railwayCrashedDeploymentStatuses } from '../railwayCrashedDeploymentStatuses.ts';

export const fetchRailwayArchiveDatabaseReadiness = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<boolean> => {
  const instance = await fetchRailwayServiceInstance(
    client,
    {
      serviceId: deployment.ids.databaseServiceId ?? '',
      environmentId: deployment.ids.environmentId ?? '',
    },
    options,
  );
  const status = instance.latestDeployment?.status;
  if (status && railwayCrashedDeploymentStatuses.has(status))
    throw new ApiError('provider_deploy_failed', 502, null, status);
  return status === 'SUCCESS';
};
