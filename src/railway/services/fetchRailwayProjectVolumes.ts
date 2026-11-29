import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { fetchRailwayVolumesPage } from '../operations/fetchRailwayVolumesPage.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';

export const fetchRailwayProjectVolumes = (
  client: ApiClient,
  { projectId }: { readonly projectId: string },
  options?: ApiOperationOptions,
): Promise<RailwayNamedResource[]> =>
  fetchAllRailwayNodes((page) => fetchRailwayVolumesPage(client, { ...page, projectId }, options));
