import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { FLY_SUSPEND_MAX_MEMORY_MB } from '../flySuspendMaxMemoryMb.ts';
import { fetchFlyMachine } from '../operations/fetchFlyMachine.ts';
import { suspendFlyMachine } from '../operations/suspendFlyMachine.ts';
import { flyMachineOfHandle } from './flyMachineOfHandle.ts';
import { waitForFlyMachineSettled } from './waitForFlyMachineSettled.ts';

export const suspendFlyInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  const machine = flyMachineOfHandle(handle);
  const memoryMb =
    handle.memoryMb ?? (await fetchFlyMachine(client, machine, options)).config?.guest?.memory_mb;
  if (memoryMb !== undefined && memoryMb > FLY_SUSPEND_MAX_MEMORY_MB)
    throw new ApiError('invalid_request', 400);
  await suspendFlyMachine(client, machine, options);
  await waitForFlyMachineSettled(client, machine, 'suspended', options);
  return { ...handle, memoryMb };
};
