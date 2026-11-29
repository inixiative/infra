import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRenderServicesPage } from '../operations/fetchRenderServicesPage.ts';

export const findRenderArchiveService = async (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
) => {
  const { items } = await fetchRenderServicesPage(
    client,
    { name: deployment.name, ownerId: deployment.workspaceId, limit: 20 },
    options,
  );
  return items.find((service) => service.name === deployment.name);
};
