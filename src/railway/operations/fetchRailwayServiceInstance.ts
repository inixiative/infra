import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import type { RailwayServiceInstanceInfo } from '../railwayContracts.ts';
import { railwayEntity } from '../railwayEntity.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

const serviceInstanceSchema = z.object({
  latestDeployment: z.object({ id: z.string().optional(), status: z.string() }).nullable(),
  domains: z.object({ serviceDomains: z.array(z.object({ domain: z.string().min(1) })) }),
  source: z.object({ repo: z.string().nullish() }).nullish(),
});

export const fetchRailwayServiceInstance = makeApiOperation({
  key: 'serviceInstances.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ serviceId: z.string().min(1), environmentId: z.string().min(1) }),
  toRequest: (variables) => ({
    query:
      'query($serviceId: String!, $environmentId: String!) { serviceInstance(serviceId: $serviceId, environmentId: $environmentId) { latestDeployment { id status } domains { serviceDomains { domain } } source { repo } } }',
    variables,
  }),
  parse: ({ body }): RailwayServiceInstanceInfo => {
    const instance = railwayEntity(
      z.object({ serviceInstance: serviceInstanceSchema.nullable() }).parse(body).serviceInstance,
    );
    return {
      latestDeployment: instance.latestDeployment,
      domains: instance.domains.serviceDomains.map((entry) => entry.domain),
      sourceRepo: instance.source?.repo,
    };
  },
});
