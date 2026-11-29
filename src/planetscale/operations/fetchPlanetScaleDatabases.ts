import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleDatabaseSchema } from '../planetscaleDatabaseSchema.ts';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePagination } from '../planetscalePagination.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleDatabases = makeApiOperation({
  key: 'databases.list',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'List PlanetScale databases', resourceKind: 'database' },
  input: z.object({ organization: z.string().min(1), ...planetscalePageInput }),
  toRequest: ({ organization, page, per_page }) => ({
    path: 'organizations/:organization/databases',
    params: { organization },
    query: { page: page ?? 1, per_page: per_page ?? planetscalePagination.pageSize },
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleDatabaseSchema).parse(body),
});
