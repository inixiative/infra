import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ReadyWaitOptions } from '../../core/readyWaitOptions.ts';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const waitForPlanetScaleBranchReady = async (
  client: ApiClient,
  input: Parameters<typeof fetchPlanetScaleBranch>[1],
  options: ReadyWaitOptions = {},
) => {
  const { intervalMs = 3_000, waitMs = 300_000, ...callOptions } = options;
  const deadline = Date.now() + waitMs;
  for (;;) {
    const branch = await fetchPlanetScaleBranch(client, input, callOptions);
    if (branch?.ready) return branch;
    const outOfTime = Date.now() + intervalMs > deadline || callOptions.signal?.aborted;
    // why: a branch PlanetScale has just been asked for can answer 404 before it exists.
    if (outOfTime && !branch) throw new ApiError('provider_not_found', 404);
    if (outOfTime)
      throw new ApiError('provider_temporarily_unavailable', 502, null, 'branch not ready', 408);
    await pause(intervalMs);
  }
};
