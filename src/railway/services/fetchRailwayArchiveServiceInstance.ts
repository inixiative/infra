import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { ArchiveDeployment } from '../../core/contracts.ts';
import { idOrThrow } from '../../core/idOrThrow.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';

export const fetchRailwayArchiveServiceInstance = (
  client: ApiClient,
  deployment: ArchiveDeployment,
  options?: ApiOperationOptions,
) =>
  fetchRailwayServiceInstance(
    client,
    {
      serviceId: idOrThrow(deployment.ids.serviceId),
      environmentId: idOrThrow(deployment.ids.environmentId),
    },
    options,
  );
