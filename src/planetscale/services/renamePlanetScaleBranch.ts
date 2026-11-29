import type { ApiClient } from '@inixiative/api-client';
import type { ReadyWaitOptions } from '../../core/readyWaitOptions.ts';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';
import { updatePlanetScaleBranch } from '../operations/updatePlanetScaleBranch.ts';
import { waitForPlanetScaleBranchReady } from './waitForPlanetScaleBranchReady.ts';

export const renamePlanetScaleBranch = async (
  client: ApiClient,
  input: { organization: string; database: string; branch: string; newName: string },
  options: ReadyWaitOptions = {},
) => {
  const { organization, database, branch, newName } = input;
  const renamed = await fetchPlanetScaleBranch(
    client,
    { organization, database, branch: newName },
    options,
  );
  if (renamed) return renamed;
  await waitForPlanetScaleBranchReady(client, { organization, database, branch }, options);
  return updatePlanetScaleBranch(client, input, options);
};
