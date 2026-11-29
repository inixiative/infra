import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalSecretSchema } from '../infisicalSecretSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalSecrets = makeApiOperation({
  key: 'secrets.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'List the secrets at an Infisical path', resourceKind: 'secret' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    secretPath: z.string().min(1).optional(),
    recursive: z.boolean().optional(),
    includeImports: z.boolean().optional(),
  }),
  toRequest: ({
    projectId,
    environment,
    secretPath = '/',
    recursive = false,
    includeImports = true,
  }) => ({
    path: 'v4/secrets',
    query: {
      projectId,
      environment,
      secretPath,
      viewSecretValue: 'true',
      expandSecretReferences: 'true',
      recursive: String(recursive),
      includeImports: String(includeImports),
    },
  }),
  parse: ({ body }) =>
    z
      .object({
        secrets: z.array(infisicalSecretSchema),
        imports: z
          .array(
            z.object({
              secretPath: z.string(),
              environment: z.string(),
              secrets: z.array(infisicalSecretSchema),
            }),
          )
          .default([]),
      })
      .parse(body),
});
