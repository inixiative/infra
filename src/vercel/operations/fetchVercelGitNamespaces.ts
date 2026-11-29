import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readVercelError } from '../readVercelError.ts';
import { vercelGitNamespaceSchema } from '../vercelGitNamespaceSchema.ts';

export const fetchVercelGitNamespaces = makeApiOperation({
  key: 'gitNamespaces.list',
  idempotent: true,
  response: 'json',
  readError: readVercelError,
  meta: { name: 'List the Git namespaces Vercel can reach', resourceKind: 'gitNamespace' },
  input: z.object({ provider: z.enum(['github', 'gitlab', 'bitbucket']) }),
  toRequest: ({ provider }) => ({ path: 'v1/integrations/git-namespaces', query: { provider } }),
  parse: ({ body }) => z.array(vercelGitNamespaceSchema).parse(body),
});
