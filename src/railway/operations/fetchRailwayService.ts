import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayEntity } from '../railwayEntity.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const fetchRailwayService = makeApiOperation({
  key: 'services.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    query: 'query($id: String!) { service(id: $id) { projectId } }',
    variables: { id: serviceId },
  }),
  parse: ({ body }) =>
    railwayEntity(
      z.object({ service: z.object({ projectId: z.string().min(1) }).nullable() }).parse(body)
        .service,
    ),
});
