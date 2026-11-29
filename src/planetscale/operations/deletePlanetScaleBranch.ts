import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const deletePlanetScaleBranch = makeApiOperation({
  key: 'branches.delete',
  idempotent: true,
  response: 'empty',
  readError: readPlanetScaleError,
  meta: { name: 'Delete a PlanetScale branch', resourceKind: 'branch' },
  input: z.object(planetscaleBranchParams),
  toRequest: (params) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch',
    method: 'DELETE',
    params,
  }),
  parse: () => undefined,
});
