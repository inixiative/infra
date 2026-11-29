import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleBranchParams } from '../planetscaleBranchParams.ts';
import { planetscaleRoleSchema } from '../planetscaleRoleSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const createPlanetScaleRole = makeApiOperation({
  key: 'roles.create',
  idempotent: false,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Create a role on a PlanetScale Postgres branch', resourceKind: 'role' },
  input: z.object({
    ...planetscaleBranchParams,
    name: z.string().min(1),
    inheritedRoles: z.array(z.string().min(1)).optional(),
    ttl: z.number().int().positive().optional(),
  }),
  toRequest: ({ organization, database, branch, name, inheritedRoles, ttl }) => ({
    path: 'organizations/:organization/databases/:database/branches/:branch/roles',
    method: 'POST',
    params: { organization, database, branch },
    body: { name, inherited_roles: inheritedRoles ?? ['postgres'], ttl },
  }),
  parse: ({ body }) => planetscaleRoleSchema.parse(body),
});
