import type { z } from 'zod';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceRuntimeState,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import type { firecrackerInstanceSchema } from '../firecrackerInstanceSchema.ts';

const runtimeStateByFirecrackerState: Readonly<Record<string, InfrastructureResourceRuntimeState>> =
  { Running: 'running', Paused: 'suspended', 'Not started': 'stopped' };

export const firecrackerInstanceStatus = (
  instance: z.infer<typeof firecrackerInstanceSchema>,
  handle?: InfrastructureResourceHandle,
): InfrastructureResourceStatus => ({
  provider: 'firecracker',
  externalId: instance.id || (handle?.externalId ?? ''),
  state: runtimeStateByFirecrackerState[instance.state] ?? 'unknown',
  providerState: instance.state,
  region: handle?.region,
  memoryMb: handle?.memoryMb,
  vcpus: handle?.vcpus,
  updatedAt: new Date().toISOString(),
});
