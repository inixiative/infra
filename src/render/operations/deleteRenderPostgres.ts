import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const deleteRenderPostgres = makeApiOperation({
  key: 'postgres.delete',
  idempotent: true,
  response: 'empty',
  input: z.object({ postgresId: z.string().min(1) }),
  toRequest: ({ postgresId }) => ({
    path: 'postgres/:postgresId',
    method: 'DELETE',
    params: { postgresId },
  }),
  parse: () => undefined,
});
