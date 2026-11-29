import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const createRailwayServiceDomain = makeApiOperation({
  key: 'serviceDomains.create',
  idempotent: false,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    serviceId: z.string().min(1),
    environmentId: z.string().min(1),
    targetPort: z.number().int().positive().optional(),
  }),
  toRequest: (input) => ({
    query:
      'mutation($input: ServiceDomainCreateInput!) { serviceDomainCreate(input: $input) { domain } }',
    variables: { input },
  }),
  parse: ({ body }) =>
    z.object({ serviceDomainCreate: z.object({ domain: z.string().min(1) }) }).parse(body)
      .serviceDomainCreate,
});
