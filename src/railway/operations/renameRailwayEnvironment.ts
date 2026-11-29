import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const renameRailwayEnvironment = makeApiOperation({
  key: 'environments.rename',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ environmentId: z.string().min(1), name: z.string().min(1) }),
  toRequest: ({ environmentId, name }) => ({
    query:
      'mutation($id: String!, $name: String!) { environmentRename(id: $id, input: { name: $name }) { id } }',
    variables: { id: environmentId, name },
  }),
  parse: ({ body }) =>
    z.object({ environmentRename: z.object({ id: z.string().min(1) }) }).parse(body)
      .environmentRename,
});
