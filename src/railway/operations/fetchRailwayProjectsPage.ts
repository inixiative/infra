import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayPage } from '../railwayPage.ts';
import { railwayPageInputSchema } from '../railwayPageInputSchema.ts';
import { railwayProjectSummarySchema } from '../railwayProjectSummarySchema.ts';

export const fetchRailwayProjectsPage = makeApiOperation({
  key: 'projects.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: railwayPageInputSchema.extend({ workspaceId: z.string().min(1) }),
  toRequest: ({ workspaceId, after, first = 100 }) => ({
    query:
      'query($workspaceId: String, $first: Int, $after: String) { projects(workspaceId: $workspaceId, first: $first, after: $after) { edges { node { id name environments { edges { node { id name } } } } } pageInfo { hasNextPage endCursor } } }',
    variables: { workspaceId, first, after },
  }),
  parse: ({ body }) => railwayPage(body, 'projects', railwayProjectSummarySchema),
});
