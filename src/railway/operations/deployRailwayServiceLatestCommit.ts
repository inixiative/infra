import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const deployRailwayServiceLatestCommit = makeApiOperation({
  key: 'serviceInstances.deployLatestCommit',
  idempotent: false,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    serviceId: z.string().min(1),
    environmentId: z.string().min(1),
    latestCommit: z.boolean().optional(),
  }),
  toRequest: ({ serviceId, environmentId, latestCommit = true }) => ({
    query:
      'mutation($serviceId: String!, $environmentId: String!, $latestCommit: Boolean!) { serviceInstanceDeploy(serviceId: $serviceId, environmentId: $environmentId, latestCommit: $latestCommit) }',
    variables: { serviceId, environmentId, latestCommit },
  }),
  parse: ({ body }) => {
    const { serviceInstanceDeploy } = z.object({ serviceInstanceDeploy: z.boolean() }).parse(body);
    if (!serviceInstanceDeploy) throw new ApiError('provider_temporarily_unavailable');
  },
});
