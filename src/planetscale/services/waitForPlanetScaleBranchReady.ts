import { type ApiClient, ApiError } from '@inixiative/api-client';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';
import type { PlanetScaleReadyWaitOptions } from '../planetscaleReadyWaitOptions.ts';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const waitForPlanetScaleBranchReady = async (
  client: ApiClient,
  input: Parameters<typeof fetchPlanetScaleBranch>[1],
  options: PlanetScaleReadyWaitOptions = {},
) => {
  const { intervalMs = 3_000, waitMs = 300_000, ...callOptions } = options;
  const deadline = Date.now() + waitMs;
  for (;;) {
    const branch = await fetchPlanetScaleBranch(client, input, callOptions);
    if (!branch) throw new ApiError('provider_not_found', 404);
    if (branch.ready) return branch;
    if (Date.now() + intervalMs > deadline || callOptions.signal?.aborted)
      throw new ApiError('provider_temporarily_unavailable', 502, null, 'branch not ready', 408);
    await pause(intervalMs);
  }
};
