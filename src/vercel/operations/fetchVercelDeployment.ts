import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelError } from '../readVercelError.ts';
import { vercelDeploymentSchema } from '../vercelDeploymentSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const fetchVercelDeployment = makeApiOperation({
  key: 'deployments.read',
  idempotent: true,
  response: 'json',
  readError: readVercelError,
  meta: { name: 'Read a Vercel deployment', resourceKind: 'deployment' },
  input: z.object({ idOrUrl: z.string().min(1), teamId: z.string().optional() }),
  toRequest: ({ idOrUrl, teamId }) => ({
    path: 'v13/deployments/:idOrUrl',
    params: { idOrUrl },
    query: vercelTeamQuery(teamId),
  }),
  parse: ({ body }) => vercelDeploymentSchema.parse(body),
});
