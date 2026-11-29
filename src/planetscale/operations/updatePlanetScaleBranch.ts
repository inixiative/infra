import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const updatePlanetScaleBranch = makeApiOperation({
  key: 'branches.update',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: {
    name: 'Rename a PlanetScale branch or set its deletion protection',
    resourceKind: 'branch',
  },
  input: z.object({
    ...planetscaleBranchParams,
    newName: z.string().min(1).optional(),
    deletionProtected: z.boolean().optional(),
  }),
  toRequest: ({ organization, database, branch, newName, deletionProtected }) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch',
    method: 'PATCH',
    params: { organization, database, branch },
    body: { new_name: newName, deletion_protected: deletionProtected },
  }),
  parse: ({ body }) => planetscaleBranchSchema.parse(body),
});
