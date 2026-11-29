import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createPlanetScaleDatabase } from '../operations/createPlanetScaleDatabase.ts';
import { fetchPlanetScaleDatabase } from '../operations/fetchPlanetScaleDatabase.ts';

export const ensurePlanetScaleDatabase = async (
  client: ApiClient,
  input: Parameters<typeof createPlanetScaleDatabase>[1],
  options?: ApiOperationOptions,
) => {
  try {
    return await fetchPlanetScaleDatabase(
      client,
      { organization: input.organization, database: input.name },
      options,
    );
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'provider_not_found') throw error;
  }
  return createPlanetScaleDatabase(client, input, options);
};
