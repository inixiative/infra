import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_IMAGE } from '../../core/archiveImage.ts';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { createRenderDeploy } from '../operations/createRenderDeploy.ts';
import { restoreRenderArchiveImage } from './restoreRenderArchiveImage.ts';

export const deployRenderArchiveImage = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<ArchiveDeploymentIds> => {
  const serviceId = idOrThrow(deployment.ids.serviceId);
  await restoreRenderArchiveImage(client, deployment, options);
  const deploy = await createRenderDeploy(
    client,
    { serviceId, imageUrl: `${ARCHIVE_IMAGE}:${deployment.imageVersion}` },
    options,
  );
  return { ...deployment.ids, deploymentId: deploy.id };
};
