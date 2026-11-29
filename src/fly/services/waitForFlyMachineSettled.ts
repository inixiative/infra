import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { waitForFlyMachineState } from '../operations/waitForFlyMachineState.ts';

const waitSeconds = 30;
// why: the request must outlive Fly's own wait, or it times out before Fly answers.
const waitRequestTimeoutMs = 40_000;

export const waitForFlyMachineSettled = (
  client: ApiClient,
  machine: { readonly appName: string; readonly machineId: string },
  state: 'started' | 'suspended',
  options?: ApiOperationOptions,
) =>
  waitForFlyMachineState(
    client,
    { ...machine, state, timeoutSeconds: waitSeconds },
    { ...options, timeoutMs: waitRequestTimeoutMs },
  );
