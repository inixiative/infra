import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { renderListInputSchema } from '../renderListInputSchema.ts';
import { renderListPage } from '../renderListPage.ts';
import { renderPageLimit } from '../renderPageLimit.ts';
import { renderPostgresSchema } from '../renderPostgresSchema.ts';

export const fetchRenderPostgresPage = makeApiOperation({
  key: 'postgres.list',
  idempotent: true,
  response: 'json',
  input: renderListInputSchema.extend({
    name: z.string().min(1).optional(),
    ownerId: z.string().min(1).optional(),
  }),
  toRequest: ({ cursor, limit, name, ownerId }) => ({
    path: 'postgres',
    query: {
      ...(cursor ? { cursor } : {}),
      limit: limit ?? renderPageLimit,
      ...(name ? { name } : {}),
      ...(ownerId ? { ownerId } : {}),
    },
  }),
  parse: ({ body }, { limit }) => renderListPage(body, 'postgres', renderPostgresSchema, limit),
});
