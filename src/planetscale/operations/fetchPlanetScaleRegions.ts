import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePagination } from '../planetscalePagination.ts';
import { planetscaleRegionSchema } from '../planetscaleRegionSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleRegions = makeApiOperation({
  key: 'regions.list',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'List the regions a PlanetScale organization can use', resourceKind: 'region' },
  input: z.object({ organization: z.string().min(1), ...planetscalePageInput }),
  toRequest: ({ organization, page, per_page }) => ({
    path: 'organizations/:organization/regions',
    params: { organization },
    query: { page: page ?? 1, per_page: per_page ?? planetscalePagination.pageSize },
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleRegionSchema).parse(body),
});
