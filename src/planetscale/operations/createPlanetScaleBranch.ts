import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { planetscaleBranchSchema } from '../planetscaleBranchSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const createPlanetScaleBranch = makeApiOperation({
  key: 'branches.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Create a PlanetScale branch', resourceKind: 'branch' },
  input: z.object({
    organization: z.string().min(1),
    database: z.string().min(1),
    name: z.string().min(1),
    parentBranch: z.string().min(1),
    region: z.string().min(1).optional(),
  }),
  toRequest: ({ organization, database, name, parentBranch, region }) => ({
    path: 'organizations/:organization/databases/:database/branches',
    method: 'POST',
    params: { organization, database },
    body: { name, parent_branch: parentBranch, region },
  }),
  parse: ({ body }) => planetscaleBranchSchema.parse(body),
});
