import { defineApiOperations } from '@inixiative/api-client/operation';
import { createFlyApp } from './operations/createFlyApp.ts';
import { createFlyMachine } from './operations/createFlyMachine.ts';
import { createFlyVolume } from './operations/createFlyVolume.ts';
import { destroyFlyApp } from './operations/destroyFlyApp.ts';
import { destroyFlyMachine } from './operations/destroyFlyMachine.ts';
import { fetchFlyApp } from './operations/fetchFlyApp.ts';
import { fetchFlyApps } from './operations/fetchFlyApps.ts';
import { fetchFlyMachine } from './operations/fetchFlyMachine.ts';
import { fetchFlyMachines } from './operations/fetchFlyMachines.ts';
import { fetchFlyVolumes } from './operations/fetchFlyVolumes.ts';
import { startFlyMachine } from './operations/startFlyMachine.ts';
import { suspendFlyMachine } from './operations/suspendFlyMachine.ts';
import { waitForFlyMachineState } from './operations/waitForFlyMachineState.ts';

export const flyOperations = defineApiOperations({
  'apps.list': fetchFlyApps,
  'apps.read': fetchFlyApp,
  'apps.create': createFlyApp,
  'apps.destroy': destroyFlyApp,
  'volumes.create': createFlyVolume,
  'volumes.list': fetchFlyVolumes,
  'machines.list': fetchFlyMachines,
  'machines.read': fetchFlyMachine,
  'machines.create': createFlyMachine,
  'machines.suspend': suspendFlyMachine,
  'machines.start': startFlyMachine,
  'machines.wait': waitForFlyMachineState,
  'machines.destroy': destroyFlyMachine,
});
