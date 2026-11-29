import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { ignoreNotFound } from '../../core/ignoreNotFound.ts';
import { deleteRailwayService } from '../operations/deleteRailwayService.ts';

export const destroyRailwayInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<void> => {
  await deleteRailwayService(client, { serviceId: handle.externalId }, options).catch(
    ignoreNotFound,
  );
};
