import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const setFirecrackerVmState = makeApiOperation({
  key: 'vm.setState',
  idempotent: true,
  response: 'empty',
  input: z.object({ state: z.enum(['Paused', 'Resumed']) }),
  toRequest: (body) => ({ path: 'vm', method: 'PATCH', body }),
  parse: () => undefined,
});
