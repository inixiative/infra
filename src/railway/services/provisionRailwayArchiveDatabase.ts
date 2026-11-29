import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_DATABASE } from '../../core/archiveDatabase.ts';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { deployRailwayServiceInstance } from '../operations/deployRailwayServiceInstance.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';
import { fetchRailwayServiceVariables } from '../operations/fetchRailwayServiceVariables.ts';
import { updateRailwayServiceInstance } from '../operations/updateRailwayServiceInstance.ts';
import { upsertRailwayServiceVariables } from '../operations/upsertRailwayServiceVariables.ts';
import { RAILWAY_DATABASE_SERVICE } from '../railwayDatabaseService.ts';
import { ensureRailwayProject } from './ensureRailwayProject.ts';
import { ensureRailwayService } from './ensureRailwayService.ts';
import { ensureRailwayVolume } from './ensureRailwayVolume.ts';

const databaseImage = 'pgvector/pgvector:pg17';
const databaseMount = '/var/lib/postgresql/data';

const randomHexPassword = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

export const provisionRailwayArchiveDatabase = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<ArchiveDeploymentIds> => {
  const { projectId, environmentId } = await ensureRailwayProject(
    client,
    {
      name: deployment.name,
      workspaceId: deployment.workspaceId,
      projectId: deployment.ids.projectId,
      environmentId: deployment.ids.environmentId,
    },
    options,
  );
  const serviceId =
    deployment.ids.databaseServiceId ??
    (await ensureRailwayService(
      client,
      { projectId, environmentId, name: RAILWAY_DATABASE_SERVICE },
      options,
    ));
  const service = { projectId, environmentId, serviceId };
  await ensureRailwayVolume(client, { ...service, mountPath: databaseMount }, options);
  const existing = await fetchRailwayServiceVariables(client, service, options);
  if (!existing.POSTGRES_PASSWORD)
    await upsertRailwayServiceVariables(
      client,
      {
        ...service,
        variables: {
          POSTGRES_USER: ARCHIVE_DATABASE,
          POSTGRES_DB: ARCHIVE_DATABASE,
          POSTGRES_PASSWORD: randomHexPassword(),
          PGDATA: `${databaseMount}/pgdata`,
        },
        skipDeploys: true,
      },
      options,
    );
  await updateRailwayServiceInstance(
    client,
    { serviceId, environmentId, update: { source: { image: databaseImage } } },
    options,
  );
  const instance = await fetchRailwayServiceInstance(client, { serviceId, environmentId }, options);
  if (!instance.latestDeployment)
    await deployRailwayServiceInstance(
      client,
      { serviceId, environmentId },
      { timeoutMs: slowRequestTimeoutMs, ...options },
    );
  return { projectId, environmentId, databaseServiceId: serviceId };
};
