import type { InfrastructureResourceHandle, InfrastructureResourceUsage } from './contracts.ts';

export const unmeteredInfrastructureResourceUsage = (
  handle: InfrastructureResourceHandle,
  { externalId = handle.externalId, rootfsGb = 0 }: { externalId?: string; rootfsGb?: number } = {},
): InfrastructureResourceUsage => {
  const nowIso = new Date().toISOString();
  return {
    provider: handle.provider,
    externalId,
    memoryMb: handle.memoryMb ?? 0,
    vcpus: handle.vcpus ?? 0,
    activeSeconds: 0,
    suspendedSeconds: 0,
    rootfsGb,
    metered: false,
    windowStartIso: nowIso,
    windowEndIso: nowIso,
  };
};
