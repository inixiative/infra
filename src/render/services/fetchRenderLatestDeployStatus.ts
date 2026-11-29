import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchRenderDeploysPage } from '../operations/fetchRenderDeploysPage.ts';

export const fetchRenderLatestDeployStatus = async (
  client: ApiClient,
  serviceId: string,
  options?: ApiOperationOptions,
): Promise<string | undefined> =>
  (await fetchRenderDeploysPage(client, { serviceId, limit: 1 }, options)).items[0]?.status;
