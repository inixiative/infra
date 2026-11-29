import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelCustomEnvironmentError } from '../readVercelCustomEnvironmentError.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const createVercelCustomEnvironment = makeApiOperation({
  key: 'customEnvironments.create',
  idempotent: false,
  response: 'json',
  readError: readVercelCustomEnvironmentError,
  meta: { name: 'Create a Vercel custom environment', resourceKind: 'customEnvironment' },
  input: z.object({
    idOrName: z.string().min(1),
    teamId: z.string().optional(),
    slug: z.string().min(1).max(32),
    description: z.string().max(256).optional(),
    branchMatcher: z
      .object({
        type: z.enum(['equals', 'startsWith', 'endsWith']),
        pattern: z.string().min(1).max(100),
      })
      .optional(),
    copyEnvVarsFrom: z.string().optional(),
  }),
  toRequest: ({ idOrName, teamId, ...environment }) => ({
    path: 'v9/projects/:idOrName/custom-environments',
    method: 'POST',
    params: { idOrName },
    query: vercelTeamQuery(teamId),
    body: environment,
  }),
  parse: ({ body }) => z.object({ id: z.string(), slug: z.string() }).parse(body),
});
