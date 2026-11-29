import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createRailwayBucket } from '../operations/createRailwayBucket.ts';
import { fetchRailwayProjectBuckets } from '../operations/fetchRailwayProjectBuckets.ts';
import type { RailwayNamedResource } from '../railwayContracts.ts';

export const ensureRailwayBucket = async (
  client: ApiClient,
  input: { readonly projectId: string; readonly name: string },
  options?: ApiOperationOptions,
): Promise<RailwayNamedResource> => {
  const buckets = await fetchRailwayProjectBuckets(client, { projectId: input.projectId }, options);
  const existing = buckets.find((bucket) => bucket.name === input.name);
  if (existing) return existing;
  return createRailwayBucket(client, input, options);
};
