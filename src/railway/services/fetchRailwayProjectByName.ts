import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { fetchRailwayProjectsPage } from '../operations/fetchRailwayProjectsPage.ts';
import type { RailwayProjectSummary } from '../railwayContracts.ts';

export const fetchRailwayProjectByName = async (
  client: ApiClient,
  { workspaceId, name }: { readonly workspaceId: string; readonly name: string },
  options?: ApiOperationOptions,
): Promise<RailwayProjectSummary | undefined> => {
  const projects = await fetchAllRailwayNodes((page) =>
    fetchRailwayProjectsPage(client, { ...page, workspaceId }, options),
  );
  return projects.find((project) => project.name === name);
};
