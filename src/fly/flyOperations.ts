import { defineApiOperations } from '@inixiative/api-client/operation';
import { createFlyMachine } from './operations/createFlyMachine.ts';
import { destroyFlyMachine } from './operations/destroyFlyMachine.ts';
import { fetchFlyMachine } from './operations/fetchFlyMachine.ts';
import { fetchFlyMachines } from './operations/fetchFlyMachines.ts';
import { startFlyMachine } from './operations/startFlyMachine.ts';
import { suspendFlyMachine } from './operations/suspendFlyMachine.ts';
import { waitForFlyMachineState } from './operations/waitForFlyMachineState.ts';

export const flyOperations = defineApiOperations({
  'machines.list': fetchFlyMachines,
  'machines.read': fetchFlyMachine,
  'machines.create': createFlyMachine,
  'machines.suspend': suspendFlyMachine,
  'machines.start': startFlyMachine,
  'machines.wait': waitForFlyMachineState,
  'machines.destroy': destroyFlyMachine,
});
