import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createPlanetScaleBranch } from '../operations/createPlanetScaleBranch.ts';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';

export const ensurePlanetScaleBranch = async (
  client: ApiClient,
  input: Parameters<typeof createPlanetScaleBranch>[1],
  options?: ApiOperationOptions,
) => {
  try {
    return await fetchPlanetScaleBranch(
      client,
      { organization: input.organization, database: input.database, branch: input.name },
      options,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'provider_not_found') throw error;
  }
  return createPlanetScaleBranch(client, input, options);
};
