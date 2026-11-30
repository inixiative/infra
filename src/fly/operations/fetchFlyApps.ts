import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyAppSchema } from '../flyAppSchema.ts';
import { readFlyError } from '../readFlyError.ts';

const appsListResponseSchema = z.object({
  apps: z.array(flyAppSchema).nullable().optional(),
});

export const fetchFlyApps = makeApiOperation({
  key: 'apps.list',
  idempotent: true,
  response: 'json',
  readError: readFlyError,
  input: z.object({ orgSlug: z.string().min(1) }),
  toRequest: ({ orgSlug }) => ({
    path: 'apps',
    headers: acceptJson,
    query: { org_slug: orgSlug },
  }),
  parse: ({ body }) => appsListResponseSchema.parse(body).apps ?? [],
});
