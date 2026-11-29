import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const commitRailwayEnvironmentPatch = makeApiOperation({
  key: 'environments.commitPatch',
  idempotent: false,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    environmentId: z.string().min(1),
    patch: z.record(z.string(), z.unknown()),
    commitMessage: z.string().min(1).optional(),
  }),
  toRequest: (variables) => ({
    query:
      'mutation($environmentId: String!, $patch: EnvironmentConfig!, $commitMessage: String) { environmentPatchCommit(environmentId: $environmentId, patch: $patch, commitMessage: $commitMessage) }',
    variables,
  }),
  parse: ({ body }) => {
    z.object({ environmentPatchCommit: z.string() }).parse(body);
  },
});
