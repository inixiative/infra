import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayEntity } from '../railwayEntity.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const fetchRailwayDeployment = makeApiOperation({
  key: 'deployments.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ deploymentId: z.string().min(1) }),
  toRequest: ({ deploymentId }) => ({
    query: 'query($id: String!) { deployment(id: $id) { status } }',
    variables: { id: deploymentId },
  }),
  parse: ({ body }) =>
    railwayEntity(
      z.object({ deployment: z.object({ status: z.string() }).nullable() }).parse(body).deployment,
    ),
});
