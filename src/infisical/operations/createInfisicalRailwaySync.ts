import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalRailwaySyncSchema } from '../infisicalRailwaySyncSchema.ts';
import { infisicalSyncOptionsSchema } from '../infisicalSyncOptionsSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const createInfisicalRailwaySync = makeApiOperation({
  key: 'railwaySyncs.create',
  idempotent: false,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Sync an Infisical path to a Railway service', resourceKind: 'railwaySync' },
  input: z.object({
    projectId: z.string().min(1),
    connectionId: z.string().min(1),
    name: z.string().min(1).max(256),
    environment: z.string().min(1),
    secretPath: z.string().min(1),
    syncOptions: infisicalSyncOptionsSchema,
    destinationConfig: z.object({
      projectId: z.string().min(1),
      projectName: z.string().min(1),
      environmentId: z.string().min(1),
      environmentName: z.string().min(1),
      serviceId: z.string().min(1).optional(),
      serviceName: z.string().min(1).optional(),
    }),
  }),
  toRequest: (sync) => ({ path: 'v1/secret-syncs/railway', method: 'POST', body: sync }),
  parse: ({ body }) => z.object({ secretSync: infisicalRailwaySyncSchema }).parse(body).secretSync,
});
