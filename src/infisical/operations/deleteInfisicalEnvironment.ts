import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readInfisicalError } from '../readInfisicalError.ts';

export const deleteInfisicalEnvironment = makeApiOperation({
  key: 'environments.delete',
  idempotent: true,
  response: 'empty',
  readError: readInfisicalError,
  meta: { name: 'Delete an Infisical environment', resourceKind: 'environment' },
  input: z.object({ projectId: z.string().min(1), environmentId: z.string().min(1) }),
  toRequest: (params) => ({
    path: 'v1/projects/:projectId/environments/:environmentId',
    method: 'DELETE',
    params,
  }),
  parse: () => undefined,
});
