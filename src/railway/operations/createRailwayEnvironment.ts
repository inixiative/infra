import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const createRailwayEnvironment = makeApiOperation({
  key: 'environments.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    name: z.string().min(1),
    sourceEnvironmentId: z.string().min(1).optional(),
  }),
  toRequest: (input) => ({
    query:
      'mutation($input: EnvironmentCreateInput!) { environmentCreate(input: $input) { id name } }',
    variables: { input },
  }),
  parse: ({ body }) =>
    z.object({ environmentCreate: railwayNamedResourceSchema }).parse(body).environmentCreate,
});
