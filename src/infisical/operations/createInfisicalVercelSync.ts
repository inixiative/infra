import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalSyncOptionsSchema } from '../infisicalSyncOptionsSchema.ts';
import { infisicalVercelSyncSchema } from '../infisicalVercelSyncSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const createInfisicalVercelSync = makeApiOperation({
  key: 'vercelSyncs.create',
  idempotent: false,
  response: 'json',
  readError: readInfisicalError,
  meta: {
    name: 'Sync an Infisical path to a Vercel project environment',
    resourceKind: 'vercelSync',
  },
  input: z.object({
    projectId: z.string().min(1),
    connectionId: z.string().min(1),
    name: z.string().min(1).max(256),
    description: z.string().max(256).optional(),
    environment: z.string().min(1),
    secretPath: z.string().min(1),
    syncOptions: infisicalSyncOptionsSchema,
    destinationConfig: z.object({
      app: z.string().min(1),
      appName: z.string().min(1),
      env: z.string().min(1),
      teamId: z.string().min(1),
      branch: z.string().min(1).optional(),
    }),
  }),
  toRequest: ({ destinationConfig, ...sync }) => ({
    path: 'v1/secret-syncs/vercel',
    method: 'POST',
    body: {
      ...sync,
      isAutoSyncEnabled: true,
      destinationConfig: { scope: 'project', ...destinationConfig },
    },
  }),
  parse: ({ body }) => z.object({ secretSync: infisicalVercelSyncSchema }).parse(body).secretSync,
});
