import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePagination } from '../planetscalePagination.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleBranches = makeApiOperation({
  key: 'branches.list',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'List a PlanetScale database’s branches', resourceKind: 'branch' },
  input: z.object({
    organization: z.string().min(1),
    database: z.string().min(1),
    ...planetscalePageInput,
  }),
  toRequest: ({ organization, database, page, per_page }) => ({
    path: 'organizations/:organization/databases/:database/branches',
    params: { organization, database },
    query: { page: page ?? 1, per_page: per_page ?? planetscalePagination.pageSize },
  }),
  parse: ({ body }) => planetscaleListSchema(planetscaleBranchSchema).parse(body),
});
