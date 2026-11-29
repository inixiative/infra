import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { assertNoEgressAllowlist } from '../../core/assertNoEgressAllowlist.ts';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { createFlyMachine } from '../operations/createFlyMachine.ts';

const flyMachineConfig = (spec: InfrastructureResourceSpec) => ({
  image: spec.image,
  env: spec.env,
  guest: { cpu_kind: spec.cpuKind ?? 'shared', cpus: spec.vcpus, memory_mb: spec.memoryMb },
  mounts: spec.volume?.volumeId
    ? [{ volume: spec.volume.volumeId, path: spec.volume.mountPath }]
    : undefined,
  auto_destroy: spec.autoDestroy ?? false,
  services: spec.port
    ? [
        {
          protocol: spec.port.protocol ?? 'tcp',
          internal_port: spec.port.internalPort,
          autostart: false,
          autostop: 'off' as const,
          ports: spec.port.publicHttps ? [{ port: 443, handlers: ['tls', 'http'] }] : undefined,
        },
      ]
    : undefined,
  checks: spec.healthcheckPath
    ? {
        httpget: {
          type: 'http' as const,
          port: spec.port?.internalPort ?? 8080,
          method: 'GET',
          path: spec.healthcheckPath,
          interval: '15s',
          timeout: '5s',
        },
      }
    : undefined,
  metadata: spec.labels,
});

export const provisionFlyInfrastructureResource = async (
  client: ApiClient,
  { appName, spec }: { readonly appName: string; readonly spec: InfrastructureResourceSpec },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  assertNoEgressAllowlist(spec.egressAllowlist);
  if (spec.volume && !spec.volume.volumeId) throw new ApiError('invalid_request', 400);
  const machine = await createFlyMachine(
    client,
    { appName, name: spec.name, region: spec.region, config: flyMachineConfig(spec) },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return {
    provider: 'fly',
    externalId: machine.id,
    name: machine.name,
    region: machine.region,
    appName,
    url: spec.port?.publicHttps ? `https://${appName}.fly.dev` : undefined,
    memoryMb: machine.config?.guest?.memory_mb ?? spec.memoryMb,
    vcpus: machine.config?.guest?.cpus ?? spec.vcpus,
    metadata: machine.instance_id ? { instanceId: machine.instance_id } : undefined,
  };
};
