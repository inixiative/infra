import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderListInputSchema } from '../renderListInputSchema.ts';
import { renderListPage } from '../renderListPage.ts';
import { renderPageLimit } from '../renderPageLimit.ts';

const ownerSchema = z.object({
  id: z.string().min(1),
  name: z.string().nullish(),
  email: z.string().nullish(),
});

export const fetchRenderOwnersPage = makeApiOperation({
  key: 'owners.list',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: renderListInputSchema,
  toRequest: ({ cursor, limit }) => ({
    path: 'owners',
    headers: acceptJson,
    query: { ...(cursor ? { cursor } : {}), limit: limit ?? renderPageLimit },
  }),
  parse: ({ body }, { limit }) => renderListPage(body, 'owner', ownerSchema, limit),
});
