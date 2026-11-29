import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const stopRailwayDeployment = makeApiOperation({
  key: 'deployments.stop',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ deploymentId: z.string().min(1) }),
  toRequest: ({ deploymentId }) => ({
    query: 'mutation($id: String!) { deploymentStop(id: $id) }',
    variables: { id: deploymentId },
  }),
  parse: ({ body }) => z.object({ deploymentStop: z.boolean() }).parse(body).deploymentStop,
});
