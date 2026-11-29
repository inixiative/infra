import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalSecret = makeApiOperation({
  key: 'secrets.read',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Read an Infisical secret’s value', resourceKind: 'secret' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    secretPath: z.string().min(1).optional(),
    secretName: z.string().min(1),
  }),
  toRequest: ({ projectId, environment, secretPath = '/', secretName }) => ({
    path: 'v4/secrets/:secretName',
    params: { secretName },
    query: { projectId, environment, secretPath },
  }),
  parse: ({ body }) =>
    z.object({ secret: z.object({ secretValue: z.string() }) }).parse(body).secret.secretValue,
});
