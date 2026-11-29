import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';
import { updatePlanetScaleBranch } from '../operations/updatePlanetScaleBranch.ts';

export const renamePlanetScaleBranch = async (
  client: ApiClient,
  input: { organization: string; database: string; branch: string; newName: string },
  options?: ApiOperationOptions,
) => {
  const { organization, database } = input;
  try {
    return await fetchPlanetScaleBranch(
      client,
      { organization, database, branch: input.newName },
      options,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'provider_not_found') throw error;
  }
  return updatePlanetScaleBranch(client, input, options);
};
