import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelError } from '../readVercelError.ts';
import { vercelProjectSchema } from '../vercelProjectSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const updateVercelProject = makeApiOperation({
  key: 'projects.update',
  idempotent: true,
  response: 'json',
  readError: readVercelError,
  meta: { name: 'Update a Vercel project', resourceKind: 'project' },
  input: z.object({
    idOrName: z.string().min(1),
    teamId: z.string().optional(),
    name: z.string().min(1).optional(),
    framework: z.string().nullish(),
    rootDirectory: z.string().nullish(),
    buildCommand: z.string().nullish(),
    installCommand: z.string().nullish(),
    outputDirectory: z.string().nullish(),
  }),
  toRequest: ({ idOrName, teamId, ...settings }) => ({
    path: 'v9/projects/:idOrName',
    method: 'PATCH',
    params: { idOrName },
    query: vercelTeamQuery(teamId),
    body: settings,
  }),
  parse: ({ body }) => vercelProjectSchema.parse(body),
});
