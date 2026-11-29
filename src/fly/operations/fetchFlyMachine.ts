import { makeApiOperation } from '@inixiative/api-client/operation';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';
import { flyMachineSchema } from '../flyMachineSchema.ts';

export const fetchFlyMachine = makeApiOperation({
  key: 'machines.read',
  idempotent: true,
  response: 'json',
  input: flyMachineInputSchema,
  toRequest: ({ appName, machineId }) => ({
    path: 'apps/:appName/machines/:machineId',
    params: { appName, machineId },
  }),
  parse: ({ body }) => flyMachineSchema.parse(body),
});
