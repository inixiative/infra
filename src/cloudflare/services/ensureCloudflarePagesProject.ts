import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createCloudflarePagesProject } from '../operations/createCloudflarePagesProject.ts';
import { fetchCloudflarePagesProject } from '../operations/fetchCloudflarePagesProject.ts';

export const ensureCloudflarePagesProject = async (
  client: ApiClient,
  input: Parameters<typeof createCloudflarePagesProject>[1],
  options?: ApiOperationOptions,
) => {
  try {
    return await fetchCloudflarePagesProject(
      client,
      { accountId: input.accountId, projectName: input.projectName },
      options,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'provider_not_found') throw error;
  }
  return createCloudflarePagesProject(client, input, options);
};
