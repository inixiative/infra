import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceStatus } from '../../core/contracts.ts';
import { fetchFlyMachines } from '../operations/fetchFlyMachines.ts';
import { flyMachineStatus } from './flyMachineStatus.ts';

export const fetchFlyInfrastructureResources = async (
  client: ApiClient,
  input: { readonly appName: string },
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus[]> =>
  (await fetchFlyMachines(client, input, options)).map((machine) => flyMachineStatus(machine));
