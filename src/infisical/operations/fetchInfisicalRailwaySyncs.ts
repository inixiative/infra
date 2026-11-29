import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalRailwaySyncSchema } from '../infisicalRailwaySyncSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalRailwaySyncs = makeApiOperation({
  key: 'railwaySyncs.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: "List Infisical's Railway secret syncs", resourceKind: 'railwaySync' },
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: ({ projectId }) => ({ path: 'v1/secret-syncs/railway', query: { projectId } }),
  parse: ({ body }) =>
    z.object({ secretSyncs: z.array(infisicalRailwaySyncSchema) }).parse(body).secretSyncs,
});
