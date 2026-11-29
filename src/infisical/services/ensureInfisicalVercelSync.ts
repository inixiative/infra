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
  const create = () =>
    createInfisicalVercelSync(
      client,
      {
        ...input,
        // why: otherwise a sync deletes every Vercel variable Infisical doesn't hold.
        syncOptions: { initialSyncBehavior: 'overwrite-destination', disableSecretDeletion: true },
      },
      options,
    );
  const syncs = await fetchInfisicalVercelSyncs(client, { projectId: input.projectId }, options);
  const existing = syncs.find((sync) => sync.name === input.name);
  if (!existing) return create();
  const isDrifted =
    (existing.destinationConfig?.branch || undefined) !==
    (input.destinationConfig.branch || undefined);
  if (!isDrifted && existing.syncOptions?.disableSecretDeletion) return existing;
  if (!isDrifted) throw new ApiError('conflict', 409, null, 'syncOptions.disableSecretDeletion');
  await deleteInfisicalVercelSync(client, { syncId: existing.id }, options);
  return create();
};
