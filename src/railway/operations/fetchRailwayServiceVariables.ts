import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const fetchRailwayServiceVariables = makeApiOperation({
  key: 'variables.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    serviceId: z.string().min(1),
    unrendered: z.boolean().optional(),
  }),
  toRequest: ({ unrendered = false, ...ids }) => ({
    query:
      'query($projectId: String!, $environmentId: String!, $serviceId: String, $unrendered: Boolean) { variables(projectId: $projectId, environmentId: $environmentId, serviceId: $serviceId, unrendered: $unrendered) }',
    variables: { ...ids, unrendered },
  }),
  parse: ({ body }) =>
    z.object({ variables: z.record(z.string(), z.string()) }).parse(body).variables,
});
