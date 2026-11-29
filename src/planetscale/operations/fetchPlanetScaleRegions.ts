import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePageQuery } from '../planetscalePageQuery.ts';
import { planetscaleRegionSchema } from '../planetscaleRegionSchema.ts';

export const fetchPlanetScaleRegions = makeApiOperation({
  key: 'regions.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List the regions a PlanetScale organization can use', resourceKind: 'region' },
  input: z.object({ organization: z.string().min(1), ...planetscalePageInput }),
  toRequest: ({ organization, ...page }) => ({
    path: 'organizations/:organization/regions',
    params: { organization },
    query: planetscalePageQuery(page),
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleRegionSchema).parse(body).data,
});
