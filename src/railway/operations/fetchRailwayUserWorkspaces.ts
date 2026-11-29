import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const fetchRailwayUserWorkspaces = makeApiOperation({
  key: 'userWorkspaces.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({}),
  toRequest: () => ({ query: 'query { me { workspaces { id name } } }' }),
  parse: ({ body }) =>
    z
      .object({ me: z.object({ workspaces: z.array(railwayNamedResourceSchema) }) })
      .parse(body)
      .me.workspaces.map(({ id, name }) => ({ id, name })),
});
