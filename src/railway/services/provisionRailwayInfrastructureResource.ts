import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { assertNoEgressAllowlist } from '../../core/assertNoEgressAllowlist.ts';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { deployRailwayServiceInstance } from '../operations/deployRailwayServiceInstance.ts';
import { updateRailwayServiceInstance } from '../operations/updateRailwayServiceInstance.ts';
import { upsertRailwayServiceVariables } from '../operations/upsertRailwayServiceVariables.ts';
import { ensureRailwayProject } from './ensureRailwayProject.ts';
import { ensureRailwayService } from './ensureRailwayService.ts';
import { ensureRailwayServiceDomain } from './ensureRailwayServiceDomain.ts';
import { ensureRailwayVolume } from './ensureRailwayVolume.ts';

export const provisionRailwayInfrastructureResource = async (
  client: ApiClient,
  {
    spec,
    ...placement
  }: {
    readonly spec: InfrastructureResourceSpec;
    readonly workspaceId?: string;
    readonly projectId?: string;
    readonly environmentId?: string;
  },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  assertNoEgressAllowlist(spec.egressAllowlist);
  const { projectId, environmentId } = await ensureRailwayProject(
    client,
    { ...placement, name: spec.name },
    options,
  );
  const serviceId = await ensureRailwayService(
    client,
    { projectId, environmentId, name: spec.name },
    options,
  );
  if (spec.volume)
    await ensureRailwayVolume(
      client,
      { projectId, environmentId, serviceId, mountPath: spec.volume.mountPath },
      options,
    );
  const variables = {
    ...spec.env,
    ...(spec.port ? { PORT: String(spec.port.internalPort) } : {}),
  };
  if (Object.keys(variables).length > 0)
    await upsertRailwayServiceVariables(
      client,
      { projectId, environmentId, serviceId, variables, skipDeploys: true },
      options,
    );
  await updateRailwayServiceInstance(
    client,
    {
      serviceId,
      environmentId,
      update: { source: { image: spec.image }, healthcheckPath: spec.healthcheckPath },
    },
    options,
  );
  const deploymentId = await deployRailwayServiceInstance(
    client,
    { serviceId, environmentId },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  const domain = spec.port?.publicHttps
    ? await ensureRailwayServiceDomain(
        client,
        { serviceId, environmentId, targetPort: spec.port.internalPort },
        options,
      )
    : undefined;
  return {
    provider: 'railway',
    externalId: serviceId,
    name: spec.name,
    url: domain ? `https://${domain}` : undefined,
    memoryMb: spec.memoryMb,
    vcpus: spec.vcpus,
    projectId,
    environmentId,
    metadata: { deploymentId },
  };
};
