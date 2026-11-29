import type { ApiClient } from '@inixiative/api-client';
import { ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createVercelProject } from '../operations/createVercelProject.ts';
import { fetchVercelProject } from '../operations/fetchVercelProject.ts';

export const ensureVercelProject = async (
  client: ApiClient,
  input: { name: string; teamId?: string },
  options?: ApiOperationOptions,
) => {
  try {
    return await fetchVercelProject(
      client,
      { idOrName: input.name, teamId: input.teamId },
      options,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'provider_not_found') throw error;
  }
  return createVercelProject(client, input, options);
};
