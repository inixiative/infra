import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_IMAGE } from '../../core/archiveImage.ts';
import { ARCHIVE_PORT } from '../../core/archivePort.ts';
import { archiveTokenOrThrow } from '../../core/archiveTokenOrThrow.ts';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { createRenderService } from '../operations/createRenderService.ts';
import { fetchRenderPostgresConnectionInfo } from '../operations/fetchRenderPostgresConnectionInfo.ts';
import { fetchRenderService } from '../operations/fetchRenderService.ts';
import { RENDER_REGION } from '../renderRegion.ts';
import { RENDER_SERVICE_PLAN } from '../renderServicePlan.ts';
import { findRenderArchiveService } from './findRenderArchiveService.ts';

const createArchiveService = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
) => {
  const postgresId = deployment.ids.databaseId ?? '';
  const archiveToken = archiveTokenOrThrow(deployment);
  const { internalConnectionString } = await fetchRenderPostgresConnectionInfo(
    client,
    { postgresId },
    options,
  );
  const { service } = await createRenderService(
    client,
    {
      type: 'web_service',
      name: deployment.name,
      ownerId: deployment.workspaceId,
      image: {
        ownerId: deployment.workspaceId,
        imagePath: `${ARCHIVE_IMAGE}:${deployment.imageVersion}`,
      },
      envVars: [
        { key: 'ARCHIVE_SERVER_TOKEN', value: archiveToken },
        { key: 'PORT', value: String(ARCHIVE_PORT) },
        { key: 'DATABASE_URL', value: internalConnectionString },
      ],
      serviceDetails: {
        runtime: 'image',
        plan: RENDER_SERVICE_PLAN,
        region: RENDER_REGION,
        healthCheckPath: '/health',
      },
    },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return service;
};

export const provisionRenderArchiveService = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<{ readonly ids: ArchiveDeploymentIds; readonly url: string }> => {
  const { serviceId } = deployment.ids;
  const service =
    (serviceId ? await fetchRenderService(client, { serviceId }, options) : undefined) ??
    (await findRenderArchiveService(client, deployment, options)) ??
    (await createArchiveService(client, deployment, options));
  const url = service.serviceDetails?.url;
  if (!url) throw new ApiError('provider_invalid_response');
  return { ids: { ...deployment.ids, serviceId: service.id }, url };
};
