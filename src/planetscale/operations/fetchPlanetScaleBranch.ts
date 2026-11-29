import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';

export const fetchPlanetScaleBranch = makeApiOperation({
  key: 'branches.read',
  idempotent: true,
  response: 'json',
  meta: { name: 'Read a PlanetScale branch', resourceKind: 'branch' },
  input: z.object(planetscaleBranchParams),
  toRequest: (params) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch',
    params,
  }),
  parse: ({ body }) => planetscaleBranchSchema.parse(body),
});
