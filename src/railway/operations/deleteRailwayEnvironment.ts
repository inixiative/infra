import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const deleteRailwayEnvironment = makeApiOperation({
  key: 'environments.delete',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ environmentId: z.string().min(1) }),
  toRequest: ({ environmentId }) => ({
    query: 'mutation($id: String!) { environmentDelete(id: $id) }',
    variables: { id: environmentId },
  }),
  parse: ({ body }) => {
    const { environmentDelete } = z.object({ environmentDelete: z.boolean() }).parse(body);
    if (!environmentDelete) throw new ApiError('provider_temporarily_unavailable');
  },
});
