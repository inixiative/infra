import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { ignoreNotFound } from '../../core/ignoreNotFound.ts';
import { scheduleRailwayProjectDelete } from '../operations/scheduleRailwayProjectDelete.ts';
import { fetchRailwayProjectByName } from './fetchRailwayProjectByName.ts';

export const destroyRailwayArchiveService = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<void> => {
  const projectId =
    deployment.ids.projectId ??
    (
      await fetchRailwayProjectByName(
        client,
        { workspaceId: deployment.workspaceId, name: deployment.name },
        options,
      )
    )?.id;
  if (!projectId) return;
  await scheduleRailwayProjectDelete(client, { projectId }, options).catch(ignoreNotFound);
};
