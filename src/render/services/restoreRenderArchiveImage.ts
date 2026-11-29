import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_IMAGE } from '../../core/archiveImage.ts';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { updateRenderService } from '../operations/updateRenderService.ts';

export const restoreRenderArchiveImage = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<void> => {
  await updateRenderService(
    client,
    {
      serviceId: idOrThrow(deployment.ids.serviceId),
      image: {
        ownerId: deployment.workspaceId,
        imagePath: `${ARCHIVE_IMAGE}:${deployment.imageVersion}`,
      },
    },
    options,
  );
};
