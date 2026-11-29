import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';
import { railwayPage } from '../railwayPage.ts';
import { railwayPageInputSchema } from '../railwayPageInputSchema.ts';

export const fetchRailwayEnvironmentsPage = makeApiOperation({
  key: 'environments.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: railwayPageInputSchema.extend({ projectId: z.string().min(1) }),
  toRequest: ({ projectId, after, first = 100 }) => ({
    query:
      'query($id: String!, $first: Int, $after: String) { project(id: $id) { environments(first: $first, after: $after) { edges { node { id name } } pageInfo { hasNextPage endCursor } } } }',
    variables: { id: projectId, first, after },
  }),
  parse: ({ body }) =>
    railwayPage(
      z.object({ project: z.unknown() }).parse(body).project,
      'environments',
      railwayNamedResourceSchema,
    ),
});
