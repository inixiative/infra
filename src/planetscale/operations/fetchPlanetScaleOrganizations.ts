import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscaleOrganizationSchema } from '../planetscaleOrganizationSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePageQuery } from '../planetscalePageQuery.ts';

export const fetchPlanetScaleOrganizations = makeApiOperation({
  key: 'organizations.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List PlanetScale organizations', resourceKind: 'organization' },
  input: z.object(planetscalePageInput),
  toRequest: (page) => ({ path: 'organizations', query: planetscalePageQuery(page) }),
  parse: ({ body }) => planetscaleListSchema(planetscaleOrganizationSchema).parse(body).data,
});
