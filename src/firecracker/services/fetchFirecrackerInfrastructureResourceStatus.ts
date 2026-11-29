import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type {
  InfrastructureResourceHandle,
  InfrastructureResourceStatus,
} from '../../core/contracts.ts';
import { fetchFirecrackerInstance } from '../operations/fetchFirecrackerInstance.ts';
import { firecrackerInstanceStatus } from './firecrackerInstanceStatus.ts';

export const fetchFirecrackerInfrastructureResourceStatus = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceStatus> =>
  firecrackerInstanceStatus(await fetchFirecrackerInstance(client, {}, options), handle);
