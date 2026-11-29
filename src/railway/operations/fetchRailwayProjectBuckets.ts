import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayEntity } from '../railwayEntity.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const fetchRailwayProjectBuckets = makeApiOperation({
  key: 'buckets.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: ({ projectId }) => ({
    query: 'query($id: String!) { project(id: $id) { buckets { id name } } }',
    variables: { id: projectId },
  }),
  parse: ({ body }) =>
    railwayEntity(
      z
        .object({
          project: z.object({ buckets: z.array(railwayNamedResourceSchema).nullish() }).nullable(),
        })
        .parse(body).project,
    ).buckets ?? [],
});
