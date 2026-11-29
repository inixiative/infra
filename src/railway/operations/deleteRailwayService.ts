import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const deleteRailwayService = makeApiOperation({
  key: 'services.delete',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    query: 'mutation($id: String!) { serviceDelete(id: $id) }',
    variables: { id: serviceId },
  }),
  parse: () => undefined,
});
