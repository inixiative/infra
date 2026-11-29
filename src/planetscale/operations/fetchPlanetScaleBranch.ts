import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleBranch = makeApiOperation({
  key: 'branches.read',
  idempotent: true,
  readableStatuses: [404],
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Read a PlanetScale branch', resourceKind: 'branch' },
  input: z.object(planetscaleBranchParams),
  toRequest: (params) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch',
    params,
  }),
  parse: ({ status, body }) => (status === 404 ? null : planetscaleBranchSchema.parse(body)),
});
