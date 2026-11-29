import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalAppConnectionSchema } from '../infisicalAppConnectionSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const createInfisicalVercelConnection = makeApiOperation({
  key: 'vercelConnections.create',
  idempotent: false,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Connect Infisical to Vercel with an API token', resourceKind: 'vercelConnection' },
  input: z.object({
    projectId: z.string().min(1),
    name: z.string().min(1).max(64),
    apiToken: z.string().min(1),
  }),
  toRequest: ({ projectId, name, apiToken }) => ({
    path: 'v1/app-connections/vercel',
    method: 'POST',
    body: { projectId, name, method: 'api-token', credentials: { apiToken } },
  }),
  parse: ({ body }) =>
    z.object({ appConnection: infisicalAppConnectionSchema }).parse(body).appConnection,
});
