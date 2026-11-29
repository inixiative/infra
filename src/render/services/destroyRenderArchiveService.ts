import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { ignoreNotFound } from '../../core/ignoreNotFound.ts';
import { deleteRenderPostgres } from '../operations/deleteRenderPostgres.ts';
import { deleteRenderService } from '../operations/deleteRenderService.ts';
import { findRenderArchivePostgres } from './findRenderArchivePostgres.ts';
import { findRenderArchiveService } from './findRenderArchiveService.ts';

export const destroyRenderArchiveService = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<void> => {
  const serviceId =
    deployment.ids.serviceId ?? (await findRenderArchiveService(client, deployment, options))?.id;
  if (serviceId) await deleteRenderService(client, { serviceId }, options).catch(ignoreNotFound);
  const postgresId =
    deployment.ids.databaseId ?? (await findRenderArchivePostgres(client, deployment, options))?.id;
  if (postgresId) await deleteRenderPostgres(client, { postgresId }, options).catch(ignoreNotFound);
};
