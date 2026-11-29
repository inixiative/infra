import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRenderPostgres } from '../operations/fetchRenderPostgres.ts';

const failedStatuses = new Set(['unavailable', 'suspended']);

export const fetchRenderArchiveDatabaseReadiness = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
): Promise<boolean> => {
  const postgresId = deployment.ids.databaseId ?? '';
  const { status } = await fetchRenderPostgres(client, { postgresId }, options);
  if (failedStatuses.has(status)) throw new ApiError('provider_deploy_failed', 502, null, status);
  return status === 'available';
};
