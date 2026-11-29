import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { startFlyMachine } from '../operations/startFlyMachine.ts';
import { flyMachineOfHandle } from './flyMachineOfHandle.ts';
import { waitForFlyMachineSettled } from './waitForFlyMachineSettled.ts';

export const wakeFlyInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  const machine = flyMachineOfHandle(handle);
  await startFlyMachine(client, machine, options);
  await waitForFlyMachineSettled(client, machine, 'started', options);
  return handle;
};
