import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelError } from '../readVercelError.ts';
import { vercelProjectSchema } from '../vercelProjectSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const fetchVercelProject = makeApiOperation({
  key: 'projects.read',
  idempotent: true,
  readableStatuses: [404],
  response: 'json',
  readError: readVercelError,
  meta: { name: 'Read a Vercel project', resourceKind: 'project' },
  input: z.object({ idOrName: z.string().min(1), teamId: z.string().optional() }),
  toRequest: ({ idOrName, teamId }) => ({
    path: 'v9/projects/:idOrName',
    params: { idOrName },
    query: vercelTeamQuery(teamId),
  }),
  parse: ({ status, body }) => (status === 404 ? null : vercelProjectSchema.parse(body)),
});
