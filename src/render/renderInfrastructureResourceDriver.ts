import type {
  InfrastructureResourceCredentials,
  InfrastructureResourceDriver,
  InfrastructureResourceHandle,
  InfrastructureResourceRuntimeState,
  InfrastructureResourceSpec,
  InfrastructureResourceStatus,
  InfrastructureResourceUsage,
} from '../core/contracts.ts';
import { assertNoEgressAllowlist, InfraError } from '../core/infraError.ts';
import { RENDER_REGION } from './renderArchiveDriver.ts';
import { RENDER_FAILED_DEPLOY_STATUSES, renderPlanForMemoryMb } from './renderPlans.ts';
import { deleteRenderResource, sendRenderRequest } from './renderRequest.ts';

type RenderInfrastructureResourceService = {
  id: string;
  name: string;
  suspended?: 'suspended' | 'not_suspended';
  serviceDetails?: {
    url?: string;
    region?: string;
    plan?: string;
  };
};

const requireRenderToken = (credentials: InfrastructureResourceCredentials): string => {
  if (!credentials.token) {
    throw new InfraError('authentication_failed', 'Render API token is required', {
      provider: 'render',
    });
  }
  return credentials.token;
};

const mapRenderRuntimeState = (
  service: RenderInfrastructureResourceService,
  latestDeployStatus?: string,
): InfrastructureResourceRuntimeState => {
  if (service.suspended === 'suspended') return 'suspended';
  if (!latestDeployStatus) return 'provisioning';
  if (latestDeployStatus === 'live') return 'running';
  if (RENDER_FAILED_DEPLOY_STATUSES.has(latestDeployStatus)) return 'failed';
  if (latestDeployStatus === 'deactivated') return 'stopped';
  return 'starting';
};

export const renderInfrastructureResourceDriver: InfrastructureResourceDriver = {
  provider: 'render',
  provisionInfrastructureResource: async (
    credentials: InfrastructureResourceCredentials,
    spec: InfrastructureResourceSpec,
  ): Promise<InfrastructureResourceHandle> => {
    const token = requireRenderToken(credentials);
    assertNoEgressAllowlist(spec.egressAllowlist, 'render');
    if (!credentials.workspaceId) {
      throw new InfraError(
        'invalid_request',
        'Render infrastructure resource provisioning requires workspaceId',
        {
          provider: 'render',
        },
      );
    }

    const envVars = Object.entries({
      ...(spec.env ?? {}),
      ...(spec.port ? { PORT: String(spec.port.internalPort) } : {}),
    }).map(([key, value]) => ({ key, value }));

    const serviceType = spec.port?.publicHttps ? 'web_service' : 'background_worker';
    const region = spec.region ?? RENDER_REGION;
    const plan = renderPlanForMemoryMb(spec.memoryMb).id;
    const created = await sendRenderRequest<{
      service: RenderInfrastructureResourceService;
      deployId?: string;
    }>(
      token,
      '/services',
      {
        method: 'POST',
        body: {
          type: serviceType,
          name: spec.name,
          ownerId: credentials.workspaceId,
          image: {
            ownerId: credentials.workspaceId,
            imagePath: spec.image,
          },
          envVars,
          serviceDetails: {
            runtime: 'image',
            plan,
            region,
            ...(serviceType === 'web_service' && spec.healthcheckPath
              ? { healthCheckPath: spec.healthcheckPath }
              : {}),
            ...(spec.volume
              ? {
                  disk: {
                    name: spec.volume.name,
                    mountPath: spec.volume.mountPath,
                    sizeGB: spec.volume.sizeGb ?? 10,
                  },
                }
              : {}),
          },
        },
      },
      credentials.apiUrl,
    );

    return {
      provider: 'render',
      externalId: created.service.id,
      name: created.service.name,
      region: created.service.serviceDetails?.region ?? region,
      url: created.service.serviceDetails?.url,
      memoryMb: spec.memoryMb,
      vcpus: spec.vcpus,
      metadata: created.deployId ? { deployId: created.deployId } : undefined,
    };
  },
  suspendInfrastructureResource: async (
    credentials: InfrastructureResourceCredentials,
    handle: InfrastructureResourceHandle,
  ): Promise<InfrastructureResourceHandle> => {
    const token = requireRenderToken(credentials);
    await sendRenderRequest(
      token,
      `/services/${encodeURIComponent(handle.externalId)}/suspend`,
      { method: 'POST' },
      credentials.apiUrl,
    );
    return handle;
  },
  wakeInfrastructureResource: async (
    credentials: InfrastructureResourceCredentials,
    handle: InfrastructureResourceHandle,
  ): Promise<InfrastructureResourceHandle> => {
    const token = requireRenderToken(credentials);
    await sendRenderRequest(
      token,
      `/services/${encodeURIComponent(handle.externalId)}/resume`,
      { method: 'POST' },
      credentials.apiUrl,
    );
    return handle;
  },
  fetchInfrastructureResourceStatus: async (
    credentials: InfrastructureResourceCredentials,
    handle: InfrastructureResourceHandle,
  ): Promise<InfrastructureResourceStatus> => {
    const token = requireRenderToken(credentials);
    const encodedId = encodeURIComponent(handle.externalId);
    const service = await sendRenderRequest<RenderInfrastructureResourceService>(
      token,
      `/services/${encodedId}`,
      {},
      credentials.apiUrl,
    );
    const deploys = await sendRenderRequest<{ deploy: { status: string } }[]>(
      token,
      `/services/${encodedId}/deploys?limit=1`,
      {},
      credentials.apiUrl,
    );
    const latestDeployStatus = deploys[0]?.deploy.status;
    return {
      provider: 'render',
      externalId: service.id,
      state: mapRenderRuntimeState(service, latestDeployStatus),
      providerState:
        service.suspended === 'suspended' ? 'suspended' : (latestDeployStatus ?? 'provisioning'),
      region: service.serviceDetails?.region ?? handle.region,
      url: service.serviceDetails?.url ?? handle.url,
      memoryMb: handle.memoryMb,
      vcpus: handle.vcpus,
      updatedAt: new Date().toISOString(),
    };
  },
  fetchInfrastructureResourceUsage: async (
    credentials: InfrastructureResourceCredentials,
    handle: InfrastructureResourceHandle,
  ): Promise<InfrastructureResourceUsage> => {
    await renderInfrastructureResourceDriver.fetchInfrastructureResourceStatus(credentials, handle);
    const nowIso = new Date().toISOString();
    return {
      provider: 'render',
      externalId: handle.externalId,
      memoryMb: handle.memoryMb ?? 0,
      vcpus: handle.vcpus ?? 0,
      activeSeconds: 0,
      suspendedSeconds: 0,
      rootfsGb: 0,
      metered: false,
      windowStartIso: nowIso,
      windowEndIso: nowIso,
    };
  },
  destroyInfrastructureResource: async (
    credentials: InfrastructureResourceCredentials,
    handle: InfrastructureResourceHandle,
  ): Promise<void> => {
    const token = requireRenderToken(credentials);
    await deleteRenderResource(
      token,
      `/services/${encodeURIComponent(handle.externalId)}`,
      credentials.apiUrl,
    );
  },
};
