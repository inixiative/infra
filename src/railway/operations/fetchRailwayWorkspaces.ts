import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const fetchRailwayWorkspaces = makeApiOperation({
  key: 'workspaces.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({}),
  toRequest: () => ({ query: 'query { apiToken { workspaces { id name } } }' }),
  parse: ({ body }) =>
    z
      .object({ apiToken: z.object({ workspaces: z.array(railwayNamedResourceSchema) }) })
      .parse(body)
      .apiToken.workspaces.map(({ id, name }) => ({ id, name })),
});
