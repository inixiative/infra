import type { z } from 'zod';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceRuntimeState,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import { RENDER_FAILED_DEPLOY_STATUSES } from '../renderFailedDeployStatuses.ts';
import type { renderServiceSchema } from '../renderServiceSchema.ts';

const runtimeState = (
  suspended: boolean,
  latestDeployStatus: string | undefined,
): InfrastructureResourceRuntimeState => {
  if (suspended) return 'suspended';
  if (!latestDeployStatus) return 'provisioning';
  if (latestDeployStatus === 'live') return 'running';
  if (RENDER_FAILED_DEPLOY_STATUSES.has(latestDeployStatus)) return 'failed';
  if (latestDeployStatus === 'deactivated') return 'stopped';
  return 'starting';
};

export const renderServiceStatus = (
  service: z.infer<typeof renderServiceSchema>,
  latestDeployStatus: string | undefined,
  handle?: InfrastructureResourceHandle,
): InfrastructureResourceStatus => {
  const suspended = service.suspended === 'suspended';
  return {
    provider: 'render',
    externalId: service.id,
    name: service.name,
    state: runtimeState(suspended, latestDeployStatus),
    providerState: suspended ? 'suspended' : (latestDeployStatus ?? 'provisioning'),
    region: service.serviceDetails?.region ?? handle?.region,
    url: service.serviceDetails?.url ?? handle?.url,
    memoryMb: handle?.memoryMb,
    vcpus: handle?.vcpus,
    createdAt: service.createdAt,
    updatedAt: service.updatedAt ?? new Date().toISOString(),
  };
};
