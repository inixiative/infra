import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalSecretImportSchema } from '../infisicalSecretImportSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalSecretImports = makeApiOperation({
  key: 'secretImports.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'List the imports into an Infisical path', resourceKind: 'secretImport' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    path: z.string().min(1),
  }),
  toRequest: ({ projectId, environment, path }) => ({
    path: 'v2/secret-imports',
    query: { projectId, environment, path },
  }),
  parse: ({ body }) =>
    z.object({ secretImports: z.array(infisicalSecretImportSchema) }).parse(body).secretImports,
});
