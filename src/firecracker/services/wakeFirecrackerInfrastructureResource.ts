import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { fetchFirecrackerInstance } from '../operations/fetchFirecrackerInstance.ts';
import { loadFirecrackerSnapshot } from '../operations/loadFirecrackerSnapshot.ts';
import { runFirecrackerAction } from '../operations/runFirecrackerAction.ts';
import { setFirecrackerVmState } from '../operations/setFirecrackerVmState.ts';

export const wakeFirecrackerInfrastructureResource = async (
  client: ApiClient,
  handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<InfrastructureResourceHandle> => {
  const { state } = await fetchFirecrackerInstance(client, {}, options);
  if (state === 'Paused') {
    await setFirecrackerVmState(client, { state: 'Resumed' }, options);
    return handle;
  }
  if (state !== 'Not started') return handle;
  if (!handle.snapshotPath || !handle.memFilePath) {
    await runFirecrackerAction(client, { action_type: 'InstanceStart' }, options);
    return handle;
  }
  await loadFirecrackerSnapshot(
    client,
    {
      snapshot_path: handle.snapshotPath,
      mem_backend: { backend_path: handle.memFilePath, backend_type: 'File' },
      track_dirty_pages: handle.metadata?.trackDirtyPages === 'true',
      resume_vm: true,
    },
    { timeoutMs: slowRequestTimeoutMs, ...options },
  );
  return handle;
};
