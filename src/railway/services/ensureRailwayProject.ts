import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { createRailwayProject } from '../operations/createRailwayProject.ts';
import { fetchRailwayEnvironmentsPage } from '../operations/fetchRailwayEnvironmentsPage.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';
import { fetchRailwayProjectByName } from './fetchRailwayProjectByName.ts';

const productionEnvironmentId = (environments: readonly RailwayNamedResource[]) => {
  const environment =
    environments.find((candidate) => candidate.name === 'production') ?? environments[0];
  if (!environment) throw new ApiError('provider_not_found');
  return environment.id;
};

export const ensureRailwayProject = async (
  client: ApiClient,
  {
    name,
    workspaceId = '',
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
    const environments = await fetchAllRailwayNodes((page) =>
      fetchRailwayEnvironmentsPage(client, { ...page, projectId }, options),
    );
    return { projectId, environmentId: productionEnvironmentId(environments) };
  }
  const project =
    (await fetchRailwayProjectByName(client, { workspaceId, name }, options)) ??
    (await createRailwayProject(
      client,
      { workspaceId, name },
      { timeoutMs: slowRequestTimeoutMs, ...options },
    ));
  return { projectId: project.id, environmentId: productionEnvironmentId(project.environments) };
};
