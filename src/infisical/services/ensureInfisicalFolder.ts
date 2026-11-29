import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createInfisicalFolder } from '../operations/createInfisicalFolder.ts';
import { fetchInfisicalFolders } from '../operations/fetchInfisicalFolders.ts';

export const ensureInfisicalFolder = async (
  client: ApiClient,
  input: Parameters<typeof createInfisicalFolder>[1],
  options?: ApiOperationOptions,
) => {
  const { projectId, environment, path } = input;
  const existing = (
    await fetchInfisicalFolders(client, { projectId, environment, path }, options)
  ).find((folder) => folder.name === input.name);
  if (existing) return existing;
  return createInfisicalFolder(client, input, options);
};
