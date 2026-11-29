import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readInfisicalError } from '../readInfisicalError.ts';

export const deleteInfisicalVercelSync = makeApiOperation({
  key: 'vercelSyncs.delete',
  idempotent: true,
  response: 'empty',
  readError: readInfisicalError,
  meta: { name: 'Delete an Infisical Vercel secret sync', resourceKind: 'vercelSync' },
  input: z.object({ syncId: z.string().min(1) }),
  toRequest: (params) => ({ path: 'v1/secret-syncs/vercel/:syncId', method: 'DELETE', params }),
  parse: () => undefined,
});
