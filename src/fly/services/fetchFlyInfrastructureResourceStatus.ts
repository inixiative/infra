import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import { fetchFlyMachine } from '../operations/fetchFlyMachine.ts';
import { flyMachineOfHandle } from './flyMachineOfHandle.ts';
import { flyMachineStatus } from './flyMachineStatus.ts';

export const fetchFlyInfrastructureResourceStatus = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus> =>
  flyMachineStatus(await fetchFlyMachine(client, flyMachineOfHandle(handle), options), handle);
