import { defineApiOperations } from '@inixiative/api-client/operation';
import { createFirecrackerSnapshot } from './operations/createFirecrackerSnapshot.ts';
import { fetchFirecrackerInstance } from './operations/fetchFirecrackerInstance.ts';
import { loadFirecrackerSnapshot } from './operations/loadFirecrackerSnapshot.ts';
import { runFirecrackerAction } from './operations/runFirecrackerAction.ts';
import { setFirecrackerBootSource } from './operations/setFirecrackerBootSource.ts';
import { setFirecrackerDrive } from './operations/setFirecrackerDrive.ts';
import { setFirecrackerMachineConfig } from './operations/setFirecrackerMachineConfig.ts';
import { setFirecrackerNetworkInterface } from './operations/setFirecrackerNetworkInterface.ts';
import { setFirecrackerVmState } from './operations/setFirecrackerVmState.ts';

export const firecrackerOperations = defineApiOperations({
  'actions.run': runFirecrackerAction,
  'bootSource.set': setFirecrackerBootSource,
  'drives.set': setFirecrackerDrive,
  'instance.read': fetchFirecrackerInstance,
  'machineConfig.set': setFirecrackerMachineConfig,
  'networkInterfaces.set': setFirecrackerNetworkInterface,
  'snapshots.create': createFirecrackerSnapshot,
  'snapshots.load': loadFirecrackerSnapshot,
  'vm.setState': setFirecrackerVmState,
});
