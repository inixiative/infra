import type { ApiClient } from '@inixiative/api-client';
import { createPlanetScaleBranch } from '../operations/createPlanetScaleBranch.ts';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';
import type { PlanetScaleReadyWaitOptions } from '../planetscaleReadyWaitOptions.ts';
import { waitForPlanetScaleBranchReady } from './waitForPlanetScaleBranchReady.ts';

export const ensurePlanetScaleBranch = async (
  client: ApiClient,
  input: Parameters<typeof createPlanetScaleBranch>[1],
  options: PlanetScaleReadyWaitOptions = {},
) => {
  const { organization, database } = input;
  const existing = await fetchPlanetScaleBranch(
    client,
    { organization, database, branch: input.name },
    options,
  );
  if (existing) return existing;
  await waitForPlanetScaleBranchReady(
    client,
    { organization, database, branch: input.parentBranch },
    options,
  );
  return createPlanetScaleBranch(client, input, options);
};
