import { makeApiOperation } from '@inixiative/api-client/operation';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';

export const suspendFlyMachine = makeApiOperation({
  key: 'machines.suspend',
  idempotent: false,
  response: 'empty',
  input: flyMachineInputSchema,
  toRequest: ({ appName, machineId }) => ({
    path: 'apps/:appName/machines/:machineId/suspend',
    method: 'POST',
    params: { appName, machineId },
  }),
  parse: () => undefined,
});
