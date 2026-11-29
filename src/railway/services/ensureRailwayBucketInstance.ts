import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { commitRailwayEnvironmentPatch } from '../operations/commitRailwayEnvironmentPatch.ts';
import { fetchRailwayEnvironmentConfig } from '../operations/fetchRailwayEnvironmentConfig.ts';
import { RAILWAY_BUCKET_INSTANCE_REGION } from '../railwayBucketInstanceRegion.ts';

const bucketInstancesSchema = z
  .record(z.string(), z.object({ isDeleted: z.boolean().optional() }).passthrough())
  .optional();

export const ensureRailwayBucketInstance = async (
  client: ApiClient,
  {
    bucketId,
    environmentId,
    region = RAILWAY_BUCKET_INSTANCE_REGION,
  }: { readonly bucketId: string; readonly environmentId: string; readonly region?: string },
  options?: ApiOperationOptions,
): Promise<void> => {
  const { unmergedChangesCount, config } = await fetchRailwayEnvironmentConfig(
    client,
    { environmentId },
    options,
  );
  const instance = bucketInstancesSchema.parse(config.buckets)?.[bucketId];
  if (instance && !instance.isDeleted) return;
  if (instance?.isDeleted)
    throw new ApiError('conflict', 409, null, 'bucket instance was deleted in this environment');
  if (unmergedChangesCount > 0)
    throw new ApiError('conflict', 409, null, 'environment has staged changes');
  await commitRailwayEnvironmentPatch(
    client,
    {
      environmentId,
      patch: { buckets: { [bucketId]: { region, isCreated: true } } },
      commitMessage: 'Provision storage bucket',
    },
    options,
  );
};
