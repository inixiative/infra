import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createPlanetScaleDatabase } from '../operations/createPlanetScaleDatabase.ts';
import { fetchPlanetScaleDatabase } from '../operations/fetchPlanetScaleDatabase.ts';

export const ensurePlanetScaleDatabase = async (
  client: ApiClient,
  input: Parameters<typeof createPlanetScaleDatabase>[1],
  options?: ApiOperationOptions,
) =>
  (await fetchPlanetScaleDatabase(
    client,
    { organization: input.organization, database: input.name },
    options,
  )) ?? createPlanetScaleDatabase(client, input, options);
