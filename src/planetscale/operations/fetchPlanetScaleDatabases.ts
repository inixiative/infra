import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleDatabaseSchema } from '../planetscaleDatabaseSchema.ts';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePageQuery } from '../planetscalePageQuery.ts';

export const fetchPlanetScaleDatabases = makeApiOperation({
  key: 'databases.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List PlanetScale databases', resourceKind: 'database' },
  input: z.object({ organization: z.string().min(1), ...planetscalePageInput }),
  toRequest: ({ organization, ...page }) => ({
    path: 'organizations/:organization/databases',
    params: { organization },
    query: planetscalePageQuery(page),
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleDatabaseSchema).parse(body).data,
});
