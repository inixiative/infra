import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';

export const setFirecrackerVmState = makeApiOperation({
  key: 'vm.setState',
  idempotent: true,
  response: 'empty',
  input: z.object({ state: z.enum(['Paused', 'Resumed']) }),
  toRequest: (body) => ({ path: 'vm', headers: acceptJson, method: 'PATCH', body }),
  parse: () => undefined,
});
