import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalVercelSyncSchema } from '../infisicalVercelSyncSchema.ts';

export const fetchInfisicalVercelSyncs = makeApiOperation({
  key: 'vercelSyncs.list',
  idempotent: true,
  response: 'json',
  meta: { name: "List Infisical's Vercel secret syncs", resourceKind: 'vercelSync' },
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: ({ projectId }) => ({ path: 'v1/secret-syncs/vercel', query: { projectId } }),
  parse: ({ body }) =>
    z.object({ secretSyncs: z.array(infisicalVercelSyncSchema) }).parse(body).secretSyncs,
});
