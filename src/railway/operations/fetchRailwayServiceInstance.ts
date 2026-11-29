import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayEntity } from '../railwayEntity.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayServiceInstanceSchema } from '../railwayServiceInstanceSchema.ts';

export const fetchRailwayServiceInstance = makeApiOperation({
  key: 'serviceInstances.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ serviceId: z.string().min(1), environmentId: z.string().min(1) }),
  toRequest: (variables) => ({
    query:
      'query($serviceId: String!, $environmentId: String!) { serviceInstance(serviceId: $serviceId, environmentId: $environmentId) { latestDeployment { id status } domains { serviceDomains { domain } } source { repo image } preDeployCommand } }',
    variables,
  }),
  parse: ({ body }) =>
    railwayEntity(
      z.object({ serviceInstance: railwayServiceInstanceSchema.nullable() }).parse(body)
        .serviceInstance,
    ),
});
