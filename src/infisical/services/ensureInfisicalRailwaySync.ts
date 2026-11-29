import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createInfisicalRailwaySync } from '../operations/createInfisicalRailwaySync.ts';
import { fetchInfisicalRailwaySyncs } from '../operations/fetchInfisicalRailwaySyncs.ts';

type RailwaySyncInput = Omit<Parameters<typeof createInfisicalRailwaySync>[1], 'syncOptions'>;

export const ensureInfisicalRailwaySync = async (
  client: ApiClient,
  input: RailwaySyncInput,
  options?: ApiOperationOptions,
) => {
  const syncs = await fetchInfisicalRailwaySyncs(client, { projectId: input.projectId }, options);
  const existing = syncs.find((sync) => sync.name === input.name);
  if (!existing)
    return createInfisicalRailwaySync(
      client,
      {
        ...input,
        // why: otherwise a sync deletes every Railway variable Infisical doesn't hold.
        syncOptions: {
          initialSyncBehavior: 'import-prioritize-source',
          disableSecretDeletion: true,
        },
      },
      options,
    );
  const destination = existing.destinationConfig ?? {};
  const expected = input.destinationConfig;
  const mismatches = [
    existing.environment?.slug !== input.environment && 'environment',
    existing.folder?.path !== input.secretPath && 'secretPath',
    destination.projectId !== expected.projectId && 'destinationConfig.projectId',
    destination.environmentId !== expected.environmentId && 'destinationConfig.environmentId',
    destination.serviceId !== expected.serviceId && 'destinationConfig.serviceId',
    !existing.syncOptions?.disableSecretDeletion && 'syncOptions.disableSecretDeletion',
  ].filter((mismatch) => mismatch !== false);
  if (mismatches.length > 0) throw new ApiError('conflict', 409, null, mismatches.join(', '));
  return existing;
};
