import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { assertNoEgressAllowlist } from '../../core/assertNoEgressAllowlist.ts';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceSpec,
} from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { createRenderService } from '../operations/createRenderService.ts';
import { renderPlanForMemoryMb } from '../renderPlanForMemoryMb.ts';
import { RENDER_REGION } from '../renderRegion.ts';

export const provisionRenderInfrastructureResource = async (
  client: ApiClient,
  {
    workspaceId,
    spec,
  }: { readonly workspaceId: string; readonly spec: InfrastructureResourceSpec },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  assertNoEgressAllowlist(spec.egressAllowlist);
  const type = spec.port?.publicHttps ? 'web_service' : 'background_worker';
  const region = spec.region ?? RENDER_REGION;
  const env = { ...spec.env, ...(spec.port ? { PORT: String(spec.port.internalPort) } : {}) };
  const created = await createRenderService(
    client,
    {
      type,
      name: spec.name,
      ownerId: workspaceId,
      image: { ownerId: workspaceId, imagePath: spec.image },
      envVars: Object.entries(env).map(([key, value]) => ({ key, value })),
      serviceDetails: {
        runtime: 'image',
        plan: renderPlanForMemoryMb(spec.memoryMb).id,
        region,
        healthCheckPath: type === 'web_service' ? spec.healthcheckPath : undefined,
        disk: spec.volume
          ? {
              name: spec.volume.name,
              mountPath: spec.volume.mountPath,
              sizeGB: spec.volume.sizeGb ?? 10,
            }
          : undefined,
      },
    },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return {
    provider: 'render',
    externalId: created.service.id,
    name: created.service.name,
    region: created.service.serviceDetails?.region ?? region,
    url: created.service.serviceDetails?.url ?? undefined,
    memoryMb: spec.memoryMb,
    vcpus: spec.vcpus,
    metadata: created.deployId ? { deployId: created.deployId } : undefined,
  };
};
