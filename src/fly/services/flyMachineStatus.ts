import type { z } from 'zod';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceRuntimeState,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import type { flyMachineSchema } from '../flyMachineSchema.ts';

const runtimeStateByFlyState: Readonly<Record<string, InfrastructureResourceRuntimeState>> = {
  created: 'provisioning',
  starting: 'starting',
  started: 'running',
  suspending: 'suspending',
  suspended: 'suspended',
  stopping: 'stopping',
  stopped: 'stopped',
  destroying: 'destroying',
  destroyed: 'destroyed',
};

export const flyMachineStatus = (
  machine: z.infer<typeof flyMachineSchema>,
  handle?: InfrastructureResourceHandle,
): InfrastructureResourceStatus => ({
  provider: 'fly',
  externalId: machine.id,
  name: machine.name,
  state: runtimeStateByFlyState[machine.state] ?? 'unknown',
  providerState: machine.state,
  region: machine.region,
  ...(handle?.url === undefined ? {} : { url: handle.url }),
  memoryMb: machine.config?.guest?.memory_mb ?? handle?.memoryMb,
  vcpus: machine.config?.guest?.cpus ?? handle?.vcpus,
  createdAt: machine.created_at,
  updatedAt: machine.updated_at,
  labels: machine.config?.metadata,
});
