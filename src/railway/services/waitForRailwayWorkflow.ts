import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ReadyWaitOptions } from '../../core/readyWaitOptions.ts';
import { fetchRailwayWorkflowStatus } from '../operations/fetchRailwayWorkflowStatus.ts';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const waitForRailwayWorkflow = async (
  client: ApiClient,
  input: Parameters<typeof fetchRailwayWorkflowStatus>[1],
  options: ReadyWaitOptions = {},
): Promise<void> => {
  const { intervalMs = 2_000, waitMs = 300_000, ...callOptions } = options;
  const deadline = Date.now() + waitMs;
  for (;;) {
    const { status, error } = await fetchRailwayWorkflowStatus(client, input, callOptions);
    if (status === 'Complete') return;
    if (status === 'Error')
      throw new ApiError('provider_deploy_failed', 502, null, error ?? status);
    if (Date.now() + intervalMs > deadline || callOptions.signal?.aborted)
      throw new ApiError('provider_temporarily_unavailable', 502, null, 'workflow running', 408);
    await pause(intervalMs);
  }
};
