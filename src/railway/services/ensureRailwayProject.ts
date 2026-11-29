import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { createRailwayProject } from '../operations/createRailwayProject.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';
import { fetchRailwayProjectByName } from './fetchRailwayProjectByName.ts';
import { fetchRailwayProjectEnvironments } from './fetchRailwayProjectEnvironments.ts';

const productionEnvironmentId = (environments: readonly RailwayNamedResource[]) =>
  idOrThrow(
    (environments.find((environment) => environment.name === 'production') ?? environments[0])?.id,
  );

export const ensureRailwayProject = async (
  client: ApiClient,
  {
    name,
    workspaceId,
    projectId,
    environmentId,
  }: {
    readonly name: string;
    readonly workspaceId?: string;
    readonly projectId?: string;
    readonly environmentId?: string;
  },
  options?: ApiOperationOptions,
): Promise<{ readonly projectId: string; readonly environmentId: string }> => {
  if (projectId && environmentId) return { projectId, environmentId };
  if (projectId) {
    const environments = await fetchRailwayProjectEnvironments(client, { projectId }, options);
    return { projectId, environmentId: productionEnvironmentId(environments) };
  }
  const workspace = idOrThrow(workspaceId);
  const project =
    (await fetchRailwayProjectByName(client, { workspaceId: workspace, name }, options)) ??
    (await createRailwayProject(client, { workspaceId: workspace, name }, options));
  return { projectId: project.id, environmentId: productionEnvironmentId(project.environments) };
};
