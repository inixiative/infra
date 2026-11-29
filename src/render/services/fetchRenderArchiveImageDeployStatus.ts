import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment, ImageDeployStatus } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { fetchRenderDeploy } from '../operations/fetchRenderDeploy.ts';
import { RENDER_ENDED_DEPLOY_STATUSES } from '../renderEndedDeployStatuses.ts';

export const fetchRenderArchiveImageDeployStatus = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<ImageDeployStatus> => {
  const { status } = await fetchRenderDeploy(
    client,
    {
      serviceId: idOrThrow(deployment.ids.serviceId),
      deployId: idOrThrow(deployment.ids.deploymentId),
    },
    options,
  );
  if (status === 'live') return 'live';
  return RENDER_ENDED_DEPLOY_STATUSES.has(status) ? 'failed' : 'deploying';
};
