import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayPage } from '../railwayPage.ts';
import { railwayPageInputSchema } from '../railwayPageInputSchema.ts';

export const fetchRailwayDeploymentTriggersPage = makeApiOperation({
  key: 'deploymentTriggers.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: railwayPageInputSchema.extend({
    projectId: z.string().min(1),
    serviceId: z.string().min(1),
    environmentId: z.string().min(1),
  }),
  toRequest: ({ first = 100, ...variables }) => ({
    query:
      'query($projectId: String!, $serviceId: String!, $environmentId: String!, $first: Int, $after: String) { deploymentTriggers(projectId: $projectId, serviceId: $serviceId, environmentId: $environmentId, first: $first, after: $after) { edges { node { id branch repository provider } } pageInfo { hasNextPage endCursor } } }',
    variables: { ...variables, first },
  }),
  parse: ({ body }) =>
    railwayPage(
      body,
      'deploymentTriggers',
      z.object({
        id: z.string().min(1),
        branch: z.string(),
        repository: z.string(),
        provider: z.string(),
      }),
    ),
});
