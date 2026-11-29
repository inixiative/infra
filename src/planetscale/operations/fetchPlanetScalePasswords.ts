import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePagination } from '../planetscalePagination.ts';
import { planetscalePasswordSchema } from '../planetscalePasswordSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScalePasswords = makeApiOperation({
  key: 'passwords.list',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'List a PlanetScale branch’s passwords', resourceKind: 'password' },
  input: z.object({ ...planetscaleBranchParams, ...planetscalePageInput }),
  toRequest: ({ organization, database, branch, page, per_page }) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch/passwords',
    params: { organization, database, branch },
    query: { page: page ?? 1, per_page: per_page ?? planetscalePagination.pageSize },
  }),
  parse: ({ body }) => planetscaleListSchema(planetscalePasswordSchema).parse(body),
});
