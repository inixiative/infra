import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const updateRailwayServiceInstance = makeApiOperation({
  key: 'serviceInstances.update',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    serviceId: z.string().min(1),
    environmentId: z.string().min(1),
    update: z.object({
      source: z
        .object({ image: z.string().min(1).optional(), repo: z.string().min(1).optional() })
        .optional(),
      healthcheckPath: z.string().min(1).optional(),
      rootDirectory: z.string().optional(),
      buildCommand: z.string().optional(),
      startCommand: z.string().optional(),
      preDeployCommand: z.array(z.string().min(1)).optional(),
      sleepApplication: z.boolean().optional(),
    }),
  }),
  toRequest: ({ serviceId, environmentId, update }) => ({
    query:
      'mutation($serviceId: String!, $environmentId: String, $input: ServiceInstanceUpdateInput!) { serviceInstanceUpdate(serviceId: $serviceId, environmentId: $environmentId, input: $input) }',
    variables: { serviceId, environmentId, input: update },
  }),
  parse: ({ body }) => {
    const { serviceInstanceUpdate } = z.object({ serviceInstanceUpdate: z.boolean() }).parse(body);
    if (!serviceInstanceUpdate) throw new ApiError('provider_temporarily_unavailable');
  },
});
