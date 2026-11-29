import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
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
      serviceId: idOrThrow(deployment.ids.serviceId),
      environmentId: idOrThrow(deployment.ids.environmentId),
    },
    options,
  );
  return { ...deployment.ids, deploymentId };
};
