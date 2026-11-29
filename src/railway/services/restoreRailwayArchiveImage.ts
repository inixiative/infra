import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_IMAGE } from '../../core/archiveImage.ts';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { updateRailwayServiceInstance } from '../operations/updateRailwayServiceInstance.ts';

export const restoreRailwayArchiveImage = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<void> => {
  await updateRailwayServiceInstance(
    client,
    {
      serviceId: idOrThrow(deployment.ids.serviceId),
      environmentId: idOrThrow(deployment.ids.environmentId),
      update: { source: { image: `${ARCHIVE_IMAGE}:${deployment.imageVersion}` } },
    },
    options,
  );
};
