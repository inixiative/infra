import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';

export const destroyFlyMachine = makeApiOperation({
  key: 'machines.destroy',
  idempotent: true,
  response: 'empty',
  input: flyMachineInputSchema.extend({ force: z.boolean().optional() }),
  toRequest: ({ appName, machineId, force }) => ({
    path: 'apps/:appName/machines/:machineId',
    method: 'DELETE',
    params: { appName, machineId },
    ...(force ? { query: { force: 'true' } } : {}),
  }),
  parse: () => undefined,
});
