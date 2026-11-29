import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePageQuery } from '../planetscalePageQuery.ts';

export const fetchPlanetScaleBranches = makeApiOperation({
  key: 'branches.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List a PlanetScale database’s branches', resourceKind: 'branch' },
  input: z.object({
    organization: z.string().min(1),
    database: z.string().min(1),
    ...planetscalePageInput,
  }),
  toRequest: ({ organization, database, ...page }) => ({
    path: 'organizations/:organization/databases/:database/branches',
    params: { organization, database },
    query: planetscalePageQuery(page),
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleBranchSchema).parse(body).data,
});
