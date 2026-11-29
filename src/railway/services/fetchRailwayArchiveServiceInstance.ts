import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';

export const fetchRailwayArchiveServiceInstance = (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
) =>
  fetchRailwayServiceInstance(
    client,
    {
      serviceId: deployment.ids.serviceId ?? '',
      environmentId: deployment.ids.environmentId ?? '',
    },
    options,
  );
