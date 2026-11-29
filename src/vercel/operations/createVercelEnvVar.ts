import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelError } from '../readVercelError.ts';
import { vercelEnvironmentTargetSchema } from '../vercelEnvironmentTargetSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const createVercelEnvVar = makeApiOperation({
  key: 'envVars.create',
  idempotent: false,
  response: 'empty',
  readError: readVercelError,
  meta: { name: 'Create a Vercel environment variable', resourceKind: 'envVar' },
  input: z.object({
    idOrName: z.string().min(1),
    teamId: z.string().optional(),
    upsert: z.boolean().optional(),
    key: z.string().min(1),
    value: z.string(),
    type: z.enum(['encrypted', 'plain', 'sensitive']),
    target: z.array(vercelEnvironmentTargetSchema).min(1),
    gitBranch: z.string().max(250).optional(),
  }),
  toRequest: ({ idOrName, teamId, upsert, ...envVar }) => ({
    path: 'v10/projects/:idOrName/env',
    method: 'POST',
    params: { idOrName },
    query: { ...vercelTeamQuery(teamId), ...(upsert ? { upsert: 'true' } : {}) },
    body: envVar,
  }),
  parse: () => undefined,
});
