import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalAppConnectionSchema } from '../infisicalAppConnectionSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalVercelConnections = makeApiOperation({
  key: 'vercelConnections.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: "List Infisical's Vercel connections", resourceKind: 'vercelConnection' },
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: ({ projectId }) => ({ path: 'v1/app-connections/vercel', query: { projectId } }),
  parse: ({ body }) =>
    z.object({ appConnections: z.array(infisicalAppConnectionSchema) }).parse(body).appConnections,
});
