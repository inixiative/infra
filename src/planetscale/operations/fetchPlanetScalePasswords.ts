import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleListSchema } from '../planetscaleListSchema.ts';
import { planetscalePageInput } from '../planetscalePageInput.ts';
import { planetscalePageQuery } from '../planetscalePageQuery.ts';
import { planetscalePasswordSchema } from '../planetscalePasswordSchema.ts';

export const fetchPlanetScalePasswords = makeApiOperation({
  key: 'passwords.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List a PlanetScale branch’s passwords', resourceKind: 'password' },
  input: z.object({ ...planetscaleBranchParams, ...planetscalePageInput }),
  toRequest: ({ organization, database, branch, ...page }) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch/passwords',
    params: { organization, database, branch },
    query: planetscalePageQuery(page),
  }),
  parse: ({ body }) => planetscaleListSchema(planetscalePasswordSchema).parse(body).data,
});
