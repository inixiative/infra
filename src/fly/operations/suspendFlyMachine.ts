import { makeApiOperation } from '@inixiative/api-client/operation';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const suspendFlyMachine = makeApiOperation({
  key: 'machines.suspend',
  idempotent: false,
  response: 'empty',
  readError: readFlyError,
  input: flyMachineInputSchema,
  toRequest: ({ appName, machineId }) => ({
    path: 'apps/:appName/machines/:machineId/suspend',
    headers: acceptJson,
    method: 'POST',
    params: { appName, machineId },
  }),
  parse: () => undefined,
});
