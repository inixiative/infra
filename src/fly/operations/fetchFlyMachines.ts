import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { flyMachineSchema } from '../flyMachineSchema.ts';

export const fetchFlyMachines = makeApiOperation({
  key: 'machines.list',
  idempotent: true,
  response: 'json',
  input: z.object({ appName: z.string().min(1) }),
  toRequest: ({ appName }) => ({ path: 'apps/:appName/machines', params: { appName } }),
  parse: ({ body }) => z.array(flyMachineSchema).parse(body),
});
