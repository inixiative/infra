import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceStatus } from '../../core/contracts.ts';
import { fetchFirecrackerInstance } from '../operations/fetchFirecrackerInstance.ts';
import { firecrackerInstanceStatus } from './firecrackerInstanceStatus.ts';

export const fetchFirecrackerInfrastructureResources = async (
  client: ApiClient,
  _input: Readonly<Record<never, never>>,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus[]> => [
  firecrackerInstanceStatus(await fetchFirecrackerInstance(client, {}, options)),
];
