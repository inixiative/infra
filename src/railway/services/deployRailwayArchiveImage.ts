import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { deployRailwayServiceInstance } from '../operations/deployRailwayServiceInstance.ts';
import { restoreRailwayArchiveImage } from './restoreRailwayArchiveImage.ts';

export const deployRailwayArchiveImage = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<ArchiveDeploymentIds> => {
  await restoreRailwayArchiveImage(client, deployment, options);
  const deploymentId = await deployRailwayServiceInstance(
    client,
    {
      serviceId: deployment.ids.serviceId ?? '',
      environmentId: deployment.ids.environmentId ?? '',
    },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return { ...deployment.ids, deploymentId };
};
