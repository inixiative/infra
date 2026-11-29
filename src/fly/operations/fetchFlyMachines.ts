import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyMachineSchema } from '../flyMachineSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const fetchFlyMachines = makeApiOperation({
  key: 'machines.list',
  idempotent: true,
  response: 'json',
  readError: readFlyError,
  input: z.object({ appName: z.string().min(1) }),
  toRequest: ({ appName }) => ({
    path: 'apps/:appName/machines',
    headers: acceptJson,
    params: { appName },
  }),
  parse: ({ body }) => z.array(flyMachineSchema).parse(body),
});
