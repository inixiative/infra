import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const promotePlanetScaleBranch = makeApiOperation({
  key: 'branches.promote',
  idempotent: false,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Promote a PlanetScale branch to production', resourceKind: 'branch' },
  input: z.object({
    ...planetscaleBranchParams,
    clusterSize: z.string().min(1).optional(),
    replicas: z.number().int().min(0).optional(),
  }),
  toRequest: ({ organization, database, branch, clusterSize, replicas }) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch/promote',
    method: 'POST',
    params: { organization, database, branch },
    body: { cluster_size: clusterSize, replicas },
  }),
  parse: ({ body }) => planetscaleBranchSchema.parse(body),
});
