import type { ApiClient } from '@inixiative/api-client';
import type { ReadyWaitOptions } from '../../core/readyWaitOptions.ts';
import { createPlanetScaleRole } from '../operations/createPlanetScaleRole.ts';
import { waitForPlanetScaleBranchReady } from './waitForPlanetScaleBranchReady.ts';

export const createPlanetScaleRoleWhenBranchReady = async (
  client: ApiClient,
  input: Parameters<typeof createPlanetScaleRole>[1],
  options: ReadyWaitOptions = {},
) => {
  const { organization, database, branch } = input;
  await waitForPlanetScaleBranchReady(client, { organization, database, branch }, options);
  return createPlanetScaleRole(client, input, options);
};
