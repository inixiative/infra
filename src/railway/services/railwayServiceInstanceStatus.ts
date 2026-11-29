import type {
  InfrastructureResourceRuntimeState,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import type { RailwayServiceInstanceInfo } from '../railwayContracts.ts';

const runtimeStateByDeploymentStatus: Readonly<Record<string, InfrastructureResourceRuntimeState>> =
  {
    SUCCESS: 'running',
    SLEEPING: 'suspended',
    BUILDING: 'starting',
    DEPLOYING: 'starting',
    INITIALIZING: 'starting',
    WAITING: 'starting',
    REMOVING: 'stopping',
    REMOVED: 'stopped',
    STOPPED: 'stopped',
    FAILED: 'failed',
    CRASHED: 'failed',
  };

export const railwayServiceInstanceStatus = (
  instance: RailwayServiceInstanceInfo,
  resource: Pick<
    InfrastructureResourceStatus,
    'externalId' | 'name' | 'region' | 'url' | 'memoryMb' | 'vcpus'
  >,
): InfrastructureResourceStatus => {
  const providerState = instance.latestDeployment?.status ?? 'STOPPED';
  const [domain] = instance.domains;
  return {
    ...resource,
    provider: 'railway',
    state: runtimeStateByDeploymentStatus[providerState] ?? 'unknown',
    providerState,
    url: domain ? `https://${domain}` : resource.url,
    updatedAt: new Date().toISOString(),
  };
};
