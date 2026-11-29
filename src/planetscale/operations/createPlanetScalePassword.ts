import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscalePasswordSchema } from '../planetscalePasswordSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const createPlanetScalePassword = makeApiOperation({
  key: 'passwords.create',
  idempotent: false,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Create a password on a PlanetScale MySQL branch', resourceKind: 'password' },
  input: z.object({
    ...planetscaleBranchParams,
    name: z.string().min(1),
    role: z.enum(['reader', 'writer', 'admin', 'readwriter']).optional(),
    ttl: z.number().int().positive().optional(),
  }),
  toRequest: ({ organization, database, branch, ...password }) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch/passwords',
    method: 'POST',
    params: { organization, database, branch },
    body: password,
  }),
  parse: ({ body }) => planetscalePasswordSchema.parse(body),
});
