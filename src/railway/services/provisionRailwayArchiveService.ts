import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_DATABASE } from '../../core/archiveDatabase.ts';
import { ARCHIVE_IMAGE } from '../../core/archiveImage.ts';
import { ARCHIVE_PORT } from '../../core/archivePort.ts';
import { archiveTokenOrThrow } from '../../core/archiveTokenOrThrow.ts';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { deployRailwayServiceInstance } from '../operations/deployRailwayServiceInstance.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';
import { updateRailwayServiceInstance } from '../operations/updateRailwayServiceInstance.ts';
import { upsertRailwayServiceVariables } from '../operations/upsertRailwayServiceVariables.ts';
import { RAILWAY_ARCHIVE_SERVICE } from '../railwayArchiveService.ts';
import { railwayCrashedDeploymentStatuses } from '../railwayCrashedDeploymentStatuses.ts';
import { RAILWAY_DATABASE_SERVICE } from '../railwayDatabaseService.ts';
import { ensureRailwayService } from './ensureRailwayService.ts';
import { ensureRailwayServiceDomain } from './ensureRailwayServiceDomain.ts';

const databaseUrl = `postgresql://${ARCHIVE_DATABASE}:\${{${RAILWAY_DATABASE_SERVICE}.POSTGRES_PASSWORD}}@\${{${RAILWAY_DATABASE_SERVICE}.RAILWAY_PRIVATE_DOMAIN}}:5432/${ARCHIVE_DATABASE}`;

export const provisionRailwayArchiveService = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<{ readonly ids: ArchiveDeploymentIds; readonly url: string }> => {
  const projectId = deployment.ids.projectId ?? '';
  const environmentId = deployment.ids.environmentId ?? '';
  const serviceId =
    deployment.ids.serviceId ??
    (await ensureRailwayService(
      client,
      { projectId, environmentId, name: RAILWAY_ARCHIVE_SERVICE },
      options,
    ));
  await upsertRailwayServiceVariables(
    client,
    {
      projectId,
      environmentId,
      serviceId,
      variables: {
        ARCHIVE_SERVER_TOKEN: archiveTokenOrThrow(deployment),
        PORT: String(ARCHIVE_PORT),
        DATABASE_URL: databaseUrl,
      },
      skipDeploys: true,
    },
    options,
  );
  await updateRailwayServiceInstance(
    client,
    {
      serviceId,
      environmentId,
      update: {
        source: { image: `${ARCHIVE_IMAGE}:${deployment.imageVersion}` },
        healthcheckPath: '/health',
      },
    },
    options,
  );
  const instance = await fetchRailwayServiceInstance(client, { serviceId, environmentId }, options);
  if (!instance.latestDeployment)
    await deployRailwayServiceInstance(
      client,
      { serviceId, environmentId },
      { timeoutMs: slowRequestTimeoutMs, ...options },
    );
  const domain =
    instance.domains[0] ??
    (await ensureRailwayServiceDomain(
      client,
      { serviceId, environmentId, targetPort: ARCHIVE_PORT },
      options,
    ));
  const status = instance.latestDeployment?.status;
  if (status && railwayCrashedDeploymentStatuses.has(status))
    throw new ApiError('provider_deploy_failed', 502, null, status);
  return { ids: { ...deployment.ids, serviceId }, url: `https://${domain}` };
};
