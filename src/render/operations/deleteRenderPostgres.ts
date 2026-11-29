import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';

export const deleteRenderPostgres = makeApiOperation({
  key: 'postgres.delete',
  idempotent: true,
  response: 'empty',
  readError: readRenderError,
  input: z.object({ postgresId: z.string().min(1) }),
  toRequest: ({ postgresId }) => ({
    path: 'postgres/:postgresId',
    headers: acceptJson,
    method: 'DELETE',
    params: { postgresId },
  }),
  parse: () => undefined,
});
