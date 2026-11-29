import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { createRailwayBucket } from '../operations/createRailwayBucket.ts';
import { fetchRailwayBucketsPage } from '../operations/fetchRailwayBucketsPage.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';

export const ensureRailwayBucket = async (
  client: ApiClient,
  input: { readonly projectId: string; readonly name: string },
  options?: ApiOperationOptions,
): Promise<RailwayNamedResource> => {
  const buckets = await fetchAllRailwayNodes((page) =>
    fetchRailwayBucketsPage(client, { ...page, projectId: input.projectId }, options),
  );
  const existing = buckets.find((bucket) => bucket.name === input.name);
  if (existing) return existing;
  return createRailwayBucket(client, input, options);
};
