import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readInfisicalError } from '../readInfisicalError.ts';

export const setInfisicalSecrets = makeApiOperation({
  key: 'secrets.set',
  idempotent: true,
  response: 'empty',
  readError: readInfisicalError,
  sensitiveValues: ({ secrets }) => secrets.map(({ secretValue }) => secretValue),
  meta: { name: 'Create or update Infisical secrets in one path', resourceKind: 'secret' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    secretPath: z.string().min(1).optional(),
    secrets: z
      .array(
        z.object({
          secretKey: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
          secretValue: z.string(),
        }),
      )
      .min(1),
  }),
  toRequest: ({ projectId, environment, secretPath = '/', secrets }) => ({
    path: 'v4/secrets/batch',
    method: 'PATCH',
    body: { projectId, environment, secretPath, mode: 'upsert', secrets },
  }),
  parse: () => undefined,
});
