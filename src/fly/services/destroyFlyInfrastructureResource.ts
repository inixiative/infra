import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { ignoreNotFound } from '../../core/ignoreNotFound.ts';
import { destroyFlyMachine } from '../operations/destroyFlyMachine.ts';

export const destroyFlyInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<void> => {
  await destroyFlyMachine(
    client,
    { appName: handle.appName ?? '', machineId: handle.externalId, force: true },
    options,
  ).catch(ignoreNotFound);
};
