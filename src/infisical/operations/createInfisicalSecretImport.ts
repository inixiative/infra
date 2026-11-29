import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalSecretImportSchema } from '../infisicalSecretImportSchema.ts';

export const createInfisicalSecretImport = makeApiOperation({
  key: 'secretImports.create',
  idempotent: false,
  response: 'json',
  meta: { name: 'Import one Infisical path into another', resourceKind: 'secretImport' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    path: z.string().min(1),
    sourceEnvironment: z.string().min(1),
    sourcePath: z.string().min(1),
  }),
  toRequest: ({ projectId, environment, path, sourceEnvironment, sourcePath }) => ({
    path: 'v1/secret-imports',
    method: 'POST',
    body: {
      workspaceId: projectId,
      environment,
      path,
      import: { environment: sourceEnvironment, path: sourcePath },
    },
  }),
  parse: ({ body }) =>
    z.object({ secretImport: infisicalSecretImportSchema }).parse(body).secretImport,
});
