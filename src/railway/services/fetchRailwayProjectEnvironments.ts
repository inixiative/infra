import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { fetchRailwayEnvironmentsPage } from '../operations/fetchRailwayEnvironmentsPage.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';

export const fetchRailwayProjectEnvironments = (
  client: ApiClient,
  { projectId }: { readonly projectId: string },
  options?: ApiOperationOptions,
): Promise<RailwayNamedResource[]> =>
  fetchAllRailwayNodes((page) =>
    fetchRailwayEnvironmentsPage(client, { ...page, projectId }, options),
  );
