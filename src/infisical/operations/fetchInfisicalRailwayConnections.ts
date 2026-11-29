import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalAppConnectionSchema } from '../infisicalAppConnectionSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalRailwayConnections = makeApiOperation({
  key: 'railwayConnections.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: "List Infisical's Railway connections", resourceKind: 'railwayConnection' },
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: ({ projectId }) => ({ path: 'v1/app-connections/railway', query: { projectId } }),
  parse: ({ body }) =>
    z.object({ appConnections: z.array(infisicalAppConnectionSchema) }).parse(body).appConnections,
});
