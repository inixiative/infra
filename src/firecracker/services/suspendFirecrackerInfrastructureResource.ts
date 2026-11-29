import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { firecrackerId } from '../firecrackerId.ts';
import { createFirecrackerSnapshot } from '../operations/createFirecrackerSnapshot.ts';
import { setFirecrackerVmState } from '../operations/setFirecrackerVmState.ts';

const snapshotDirectory = '/var/lib/firecracker/snapshots';

export const suspendFirecrackerInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  const id = firecrackerId(handle.externalId);
  const snapshotPath = handle.snapshotPath ?? `${snapshotDirectory}/${id}.snap`;
  const memFilePath = handle.memFilePath ?? `${snapshotDirectory}/${id}.mem`;
  await setFirecrackerVmState(client, { state: 'Paused' }, options);
  await createFirecrackerSnapshot(
    client,
    { snapshot_type: 'Full', snapshot_path: snapshotPath, mem_file_path: memFilePath },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return { ...handle, snapshotPath, memFilePath };
};
