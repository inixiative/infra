import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelRepositoryLinkError } from '../readVercelRepositoryLinkError.ts';
import { vercelProjectSchema } from '../vercelProjectSchema.ts';
import { vercelTeamQuery } from '../vercelTeamQuery.ts';

// why: not in Vercel's OpenAPI; it is the call `vercel git connect` makes (vercel/vercel packages/cli/src/util/git/connect-git-provider.ts).
export const linkVercelProjectRepository = makeApiOperation({
  key: 'projects.link',
  idempotent: true,
  response: 'json',
  readError: readVercelRepositoryLinkError,
  meta: { name: 'Connect a Git repository to a Vercel project', resourceKind: 'project' },
  input: z.object({
    idOrName: z.string().min(1),
    teamId: z.string().optional(),
    type: z.literal('github'),
    repo: z.string().regex(/^[^/\s]+\/[^/\s]+$/),
  }),
  toRequest: ({ idOrName, teamId, type, repo }) => ({
    path: 'v9/projects/:idOrName/link',
    method: 'POST',
    params: { idOrName },
    query: vercelTeamQuery(teamId),
    body: { type, repo },
  }),
  parse: ({ body }) => vercelProjectSchema.parse(body),
});
