import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { vercelProjectSchema } from '../vercelProjectSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const fetchVercelProject = makeApiOperation({
  key: 'projects.read',
  idempotent: true,
  response: 'json',
  meta: { name: 'Read a Vercel project', resourceKind: 'project' },
  input: z.object({ idOrName: z.string().min(1), teamId: z.string().optional() }),
  toRequest: ({ idOrName, teamId }) => ({
    path: 'v9/projects/:idOrName',
    params: { idOrName },
    query: vercelTeamQuery(teamId),
  }),
  parse: ({ body }) => vercelProjectSchema.parse(body),
});
