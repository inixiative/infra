import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const createRailwayService = makeApiOperation({
  key: 'services.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    name: z.string().min(1),
  }),
  toRequest: (input) => ({
    query: 'mutation($input: ServiceCreateInput!) { serviceCreate(input: $input) { id } }',
    variables: { input },
  }),
  parse: ({ body }) =>
    z.object({ serviceCreate: z.object({ id: z.string().min(1) }) }).parse(body).serviceCreate,
});
