import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const renameRailwayService = makeApiOperation({
  key: 'services.rename',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ serviceId: z.string().min(1), name: z.string().min(1) }),
  toRequest: ({ serviceId, name }) => ({
    query:
      'mutation($id: String!, $input: ServiceUpdateInput!) { serviceUpdate(id: $id, input: $input) { id name } }',
    variables: { id: serviceId, input: { name } },
  }),
  parse: ({ body }) =>
    z.object({ serviceUpdate: railwayNamedResourceSchema }).parse(body).serviceUpdate,
});
