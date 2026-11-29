import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';
import { ignoreNotFound } from '../../core/ignoreNotFound.ts';
import { fetchFirecrackerInstance } from '../operations/fetchFirecrackerInstance.ts';
import { runFirecrackerAction } from '../operations/runFirecrackerAction.ts';

export const destroyFirecrackerInfrastructureResource = async (
  client: ApiClient,
  _handle: InfrastructureResourceHandle,
  options?: ApiOperationOptions,
): Promise<void> => {
  const instance = await fetchFirecrackerInstance(client, {}, options).catch(ignoreNotFound);
  // why: Firecracker takes SendCtrlAltDel only while Running; the host reaps paused or unstarted VMs.
  if (instance?.state !== 'Running') return;
  await runFirecrackerAction(client, { action_type: 'SendCtrlAltDel' }, options).catch(
    ignoreNotFound,
  );
};
