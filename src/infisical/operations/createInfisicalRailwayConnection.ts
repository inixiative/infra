import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalAppConnectionSchema } from '../infisicalAppConnectionSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const createInfisicalRailwayConnection = makeApiOperation({
  key: 'railwayConnections.create',
  idempotent: false,
  response: 'json',
  readError: readInfisicalError,
  meta: {
    name: 'Connect Infisical to Railway with an API token',
    resourceKind: 'railwayConnection',
  },
  input: z.object({
    projectId: z.string().min(1),
    name: z.string().min(1).max(64),
    method: z.enum(['account-token', 'project-token', 'team-token']),
    apiToken: z.string().min(1).max(255),
  }),
  toRequest: ({ projectId, name, method, apiToken }) => ({
    path: 'v1/app-connections/railway',
    method: 'POST',
    body: { projectId, name, method, credentials: { apiToken } },
  }),
  parse: ({ body }) =>
    z.object({ appConnection: infisicalAppConnectionSchema }).parse(body).appConnection,
});
