import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchPlanetScaleBranch } from '../operations/fetchPlanetScaleBranch.ts';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const waitForPlanetScaleBranchReady = async (
  client: ApiClient,
  input: Parameters<typeof fetchPlanetScaleBranch>[1],
  options: ApiOperationOptions & { intervalMs?: number; waitMs?: number } = {},
) => {
  const { intervalMs = 3_000, waitMs = 300_000, ...callOptions } = options;
  const deadline = Date.now() + waitMs;
  for (;;) {
    const branch = await fetchPlanetScaleBranch(client, input, callOptions);
    if (branch.ready) return branch;
    if (Date.now() + intervalMs > deadline || callOptions.signal?.aborted)
      throw new ApiError('provider_timed_out', 504);
    await pause(intervalMs);
  }
};
