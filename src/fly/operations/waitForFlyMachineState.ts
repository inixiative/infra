import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';

export const waitForFlyMachineState = makeApiOperation({
  key: 'machines.wait',
  idempotent: true,
  response: 'empty',
  input: flyMachineInputSchema.extend({
    state: z.enum(['started', 'stopped', 'suspended', 'destroyed']),
    timeoutSeconds: z.number().int().positive().max(60).optional(),
  }),
  toRequest: ({ appName, machineId, state, timeoutSeconds }) => ({
    path: 'apps/:appName/machines/:machineId/wait',
    params: { appName, machineId },
    query: { state, ...(timeoutSeconds === undefined ? {} : { timeout: timeoutSeconds }) },
  }),
  parse: () => undefined,
});
