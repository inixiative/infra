import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createInfisicalVercelSync } from '../operations/createInfisicalVercelSync.ts';
import { deleteInfisicalVercelSync } from '../operations/deleteInfisicalVercelSync.ts';
import { fetchInfisicalVercelSyncs } from '../operations/fetchInfisicalVercelSyncs.ts';

type VercelSyncInput = Omit<Parameters<typeof createInfisicalVercelSync>[1], 'syncOptions'>;

export const ensureInfisicalVercelSync = async (
  client: ApiClient,
  input: VercelSyncInput,
  options?: ApiOperationOptions,
) => {
  const syncs = await fetchInfisicalVercelSyncs(client, { projectId: input.projectId }, options);
  const existing = syncs.find((sync) => sync.name === input.name);
  const branch = input.destinationConfig.branch;
  const isDrifted = existing && (existing.destinationConfig?.branch ?? undefined) !== branch;
  if (existing && !isDrifted) {
    if (existing.syncOptions?.disableSecretDeletion) return existing;
    throw new ApiError('conflict', 409, null, 'syncOptions.disableSecretDeletion');
  }
  if (existing) await deleteInfisicalVercelSync(client, { syncId: existing.id }, options);
  return createInfisicalVercelSync(
    client,
    {
      ...input,
      // why: otherwise a sync deletes every Vercel variable Infisical doesn't hold.
      syncOptions: { initialSyncBehavior: 'overwrite-destination', disableSecretDeletion: true },
    },
    options,
  );
};
