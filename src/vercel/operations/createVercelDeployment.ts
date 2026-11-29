import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { readVercelError } from '../readVercelError.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const createVercelDeployment = makeApiOperation({
  key: 'deployments.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'json',
  readError: readVercelError,
  meta: { name: 'Create a Vercel deployment from a Git commit', resourceKind: 'deployment' },
  input: z.object({
    teamId: z.string().optional(),
    name: z.string().min(1),
    project: z.string().min(1),
    target: z.string().min(1).optional(),
    gitSource: z.object({
      type: z.literal('github'),
      org: z.string().min(1),
      repo: z.string().min(1),
      ref: z.string().min(1),
      sha: z.string().optional(),
    }),
  }),
  toRequest: ({ teamId, ...deployment }) => ({
    path: 'v13/deployments',
    method: 'POST',
    query: vercelTeamQuery(teamId),
    body: deployment,
  }),
  parse: ({ body }) => {
    const { id, url } = z.object({ id: z.string(), url: z.string() }).parse(body);
    return { deploymentId: id, url };
  },
});
