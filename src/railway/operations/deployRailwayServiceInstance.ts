import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const deployRailwayServiceInstance = makeApiOperation({
  key: 'serviceInstances.deploy',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    serviceId: z.string().min(1),
    environmentId: z.string().min(1),
    commitSha: z.string().min(1).optional(),
  }),
  toRequest: (variables) => ({
    query:
      'mutation($serviceId: String!, $environmentId: String!, $commitSha: String) { serviceInstanceDeployV2(serviceId: $serviceId, environmentId: $environmentId, commitSha: $commitSha) }',
    variables,
  }),
  parse: ({ body }) =>
    z.object({ serviceInstanceDeployV2: z.string().min(1) }).parse(body).serviceInstanceDeployV2,
});
