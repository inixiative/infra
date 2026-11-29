import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { createRailwayVolume } from '../operations/createRailwayVolume.ts';
import { fetchRailwayVolumeInstancesPage } from '../operations/fetchRailwayVolumeInstancesPage.ts';

export const ensureRailwayVolume = async (
  client: ApiClient,
  input: {
    readonly projectId: string;
    readonly environmentId: string;
    readonly serviceId: string;
    readonly mountPath: string;
  },
  options?: ApiOperationOptions,
): Promise<void> => {
  const { projectId, environmentId, serviceId, mountPath } = input;
  const volumes = await fetchAllRailwayNodes((page) =>
    fetchRailwayVolumeInstancesPage(client, { ...page, projectId, environmentId }, options),
  );
  const isMounted = volumes.some(
    (volume) =>
      volume.serviceId === serviceId && volume.mountPath === mountPath && !volume.deletedAt,
  );
  if (isMounted) return;
  await createRailwayVolume(client, input, options);
};
