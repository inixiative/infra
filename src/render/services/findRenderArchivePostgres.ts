import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRenderPostgresPage } from '../operations/fetchRenderPostgresPage.ts';
import { renderArchiveDatabaseName } from './renderArchiveDatabaseName.ts';

export const findRenderArchivePostgres = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
) => {
  const name = renderArchiveDatabaseName(deployment);
  const { items } = await fetchRenderPostgresPage(
    client,
    { name, ownerId: deployment.workspaceId, limit: 20 },
    options,
  );
  return items.find((postgres) => postgres.name === name);
};
