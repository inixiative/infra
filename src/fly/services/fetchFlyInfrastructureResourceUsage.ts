import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceUsage,
} from '../../core/contracts.ts';
import { rootfsGbFromMetadata } from '../../core/rootfsGbFromMetadata.ts';
import { fetchFlyMachine } from '../operations/fetchFlyMachine.ts';
import { flyMachineOfHandle } from './flyMachineOfHandle.ts';
import { flyMachineUsageWindow } from './flyMachineUsageWindow.ts';

export const fetchFlyInfrastructureResourceUsage = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceUsage> => {
  const machine = await fetchFlyMachine(client, flyMachineOfHandle(handle), options);
  const window = flyMachineUsageWindow(machine.events ?? [], machine.state, Date.now());
  return {
    provider: 'fly',
    externalId: machine.id,
    memoryMb: machine.config?.guest?.memory_mb ?? handle.memoryMb ?? 0,
    vcpus: machine.config?.guest?.cpus ?? handle.vcpus ?? 0,
    activeSeconds: window.activeSeconds,
    suspendedSeconds: window.suspendedSeconds,
    rootfsGb: rootfsGbFromMetadata(handle.metadata),
    metered: window.metered,
    windowStartIso: new Date(window.windowStartMs).toISOString(),
    windowEndIso: new Date(window.windowEndMs).toISOString(),
  };
};
