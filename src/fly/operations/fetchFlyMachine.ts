import { makeApiOperation } from '@inixiative/api-client/operation';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';
import { flyMachineSchema } from '../flyMachineSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const fetchFlyMachine = makeApiOperation({
  key: 'machines.read',
  idempotent: true,
  response: 'json',
  readError: readFlyError,
  input: flyMachineInputSchema,
  toRequest: ({ appName, machineId }) => ({
    path: 'apps/:appName/machines/:machineId',
    headers: acceptJson,
    params: { appName, machineId },
  }),
  parse: ({ body }) => flyMachineSchema.parse(body),
});
