import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelRepositoryLinkError } from '../readVercelRepositoryLinkError.ts';
import { vercelProjectSchema } from '../vercelProjectSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

export const createVercelProject = makeApiOperation({
  key: 'projects.create',
  idempotent: false,
  response: 'json',
  readError: readVercelRepositoryLinkError,
  meta: { name: 'Create a Vercel project', resourceKind: 'project' },
  input: z.object({
    name: z.string().min(1),
    teamId: z.string().optional(),
    framework: z.string().nullish(),
    rootDirectory: z.string().nullish(),
    buildCommand: z.string().nullish(),
    gitRepository: z.object({ type: z.literal('github'), repo: z.string().min(1) }).optional(),
  }),
  toRequest: ({ teamId, ...project }) => ({
    path: 'v11/projects',
    method: 'POST',
    query: vercelTeamQuery(teamId),
    body: project,
  }),
  parse: ({ body }) => vercelProjectSchema.parse(body),
});
