import { makeApiOperation } from '@inixiative/api-client/operation';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';

export const startFlyMachine = makeApiOperation({
  key: 'machines.start',
  idempotent: false,
  response: 'empty',
  input: flyMachineInputSchema,
  toRequest: ({ appName, machineId }) => ({
    path: 'apps/:appName/machines/:machineId/start',
    method: 'POST',
    params: { appName, machineId },
  }),
  parse: () => undefined,
});
