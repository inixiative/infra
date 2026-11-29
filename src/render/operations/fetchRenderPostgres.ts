import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { renderPostgresSchema } from '../renderPostgresSchema.ts';

export const fetchRenderPostgres = makeApiOperation({
  key: 'postgres.read',
  idempotent: true,
  response: 'json',
  input: z.object({ postgresId: z.string().min(1) }),
  toRequest: ({ postgresId }) => ({ path: 'postgres/:postgresId', params: { postgresId } }),
  parse: ({ body }) => renderPostgresSchema.parse(body),
});
