import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const destroyFlyMachine = makeApiOperation({
  key: 'machines.destroy',
  idempotent: true,
  response: 'empty',
  readError: readFlyError,
  input: flyMachineInputSchema.extend({ force: z.boolean().optional() }),
  toRequest: ({ appName, machineId, force }) => ({
    path: 'apps/:appName/machines/:machineId',
    headers: acceptJson,
    method: 'DELETE',
    params: { appName, machineId },
    ...(force ? { query: { force: 'true' } } : {}),
  }),
  parse: () => undefined,
});
