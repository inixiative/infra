import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const createRailwayDeploymentTrigger = makeApiOperation({
  key: 'deploymentTriggers.create',
  idempotent: false,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    serviceId: z.string().min(1),
    repository: z.string().min(1),
    branch: z.string().min(1),
    checkSuites: z.boolean().optional(),
  }),
  toRequest: ({ checkSuites = false, ...input }) => ({
    query:
      'mutation($input: DeploymentTriggerCreateInput!) { deploymentTriggerCreate(input: $input) { id } }',
    variables: { input: { ...input, provider: 'github', checkSuites } },
  }),
  parse: ({ body }) =>
    z.object({ deploymentTriggerCreate: z.object({ id: z.string().min(1) }) }).parse(body)
      .deploymentTriggerCreate,
});
