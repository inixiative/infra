import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { createRailwayDeploymentTrigger } from '../operations/createRailwayDeploymentTrigger.ts';
import { fetchRailwayDeploymentTriggersPage } from '../operations/fetchRailwayDeploymentTriggersPage.ts';
import { fetchRailwayService } from '../operations/fetchRailwayService.ts';
import { updateRailwayServiceInstance } from '../operations/updateRailwayServiceInstance.ts';

export const connectRailwayServiceToGitHub = async (
  client: ApiClient,
  {
    serviceId,
    environmentId,
    repo,
    branch = 'main',
  }: {
    readonly serviceId: string;
    readonly environmentId: string;
    readonly repo: string;
    readonly branch?: string;
  },
  options?: ApiOperationOptions,
): Promise<void> => {
  await updateRailwayServiceInstance(
    client,
    { serviceId, environmentId, update: { source: { repo } } },
    options,
  );
  const { projectId } = await fetchRailwayService(client, { serviceId }, options);
  const triggers = await fetchAllRailwayNodes((page) =>
    fetchRailwayDeploymentTriggersPage(
      client,
      { ...page, projectId, serviceId, environmentId },
      options,
    ),
  );
  if (triggers.some((trigger) => trigger.repository === repo && trigger.branch === branch)) return;
  await createRailwayDeploymentTrigger(
    client,
    { projectId, environmentId, serviceId, repository: repo, branch },
    options,
  );
};
