import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscaleOrganizationSchema } from '../planetscaleOrganizationSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePagination } from '../planetscalePagination.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleOrganizations = makeApiOperation({
  key: 'organizations.list',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'List PlanetScale organizations', resourceKind: 'organization' },
  input: z.object(planetscalePageInput),
  toRequest: ({ page, per_page }) => ({
    path: 'organizations',
    query: { page: page ?? 1, per_page: per_page ?? planetscalePagination.pageSize },
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleOrganizationSchema).parse(body),
});
