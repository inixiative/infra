import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { ARCHIVE_DATABASE } from '../../core/archiveDatabase.ts';
import type { ArchiveDeployment, ArchiveDeploymentIds } from '../../core/contracts.ts';
import { createRenderPostgres } from '../operations/createRenderPostgres.ts';
import { RENDER_DATABASE_PLAN } from '../renderDatabasePlan.ts';
import { RENDER_REGION } from '../renderRegion.ts';
import { findRenderArchivePostgres } from './findRenderArchivePostgres.ts';
import { renderArchiveDatabaseName } from './renderArchiveDatabaseName.ts';

export const provisionRenderArchiveDatabase = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<ArchiveDeploymentIds> => {
  if (deployment.ids.databaseId) return deployment.ids;
  const database =
    (await findRenderArchivePostgres(client, deployment, options)) ??
    (await createRenderPostgres(
      client,
      {
        name: renderArchiveDatabaseName(deployment),
        ownerId: deployment.workspaceId,
        plan: RENDER_DATABASE_PLAN,
        version: '17',
        region: RENDER_REGION,
        databaseName: ARCHIVE_DATABASE,
        databaseUser: ARCHIVE_DATABASE,
      },
      options,
    ));
  return { ...deployment.ids, databaseId: database.id };
};
