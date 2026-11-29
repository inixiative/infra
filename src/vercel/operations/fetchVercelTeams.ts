import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelError } from '../readVercelError.ts';
import { vercelTeamSchema } from '../vercelTeamSchema.ts';

export const fetchVercelTeams = makeApiOperation({
  key: 'teams.list',
  idempotent: true,
  response: 'json',
  readError: readVercelError,
  meta: { name: 'List Vercel teams', resourceKind: 'team' },
  input: z.object({}),
  toRequest: () => ({ path: 'v2/teams' }),
  parse: ({ body }) => z.object({ teams: z.array(vercelTeamSchema) }).parse(body).teams,
});
