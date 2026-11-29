import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const fetchRailwayWorkflowStatus = makeApiOperation({
  key: 'workflows.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ workflowId: z.string().min(1) }),
  toRequest: (variables) => ({
    query:
      'query($workflowId: String!) { workflowStatus(workflowId: $workflowId) { status error } }',
    variables,
  }),
  parse: ({ body }) =>
    z
      .object({
        workflowStatus: z.object({
          status: z.enum(['Complete', 'Error', 'NotFound', 'Running']),
          error: z.string().nullish(),
        }),
      })
      .parse(body).workflowStatus,
});
