import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment, ImageDeployStatus } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { fetchRailwayDeployment } from '../operations/fetchRailwayDeployment.ts';
import { railwayLiveDeploymentStatuses } from '../railwayLiveDeploymentStatuses.ts';

const endedStatuses = new Set(['FAILED', 'CRASHED', 'REMOVED', 'SKIPPED']);

export const fetchRailwayArchiveImageDeployStatus = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<ImageDeployStatus> => {
  const { status } = await fetchRailwayDeployment(
    client,
    { deploymentId: idOrThrow(deployment.ids.deploymentId) },
    options,
  );
  if (railwayLiveDeploymentStatuses.has(status)) return 'live';
  return endedStatuses.has(status) ? 'failed' : 'deploying';
};
