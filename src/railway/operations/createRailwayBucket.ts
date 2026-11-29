import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const createRailwayBucket = makeApiOperation({
  key: 'buckets.create',
  idempotent: false,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ projectId: z.string().min(1), name: z.string().min(1) }),
  toRequest: (input) => ({
    query: 'mutation($input: BucketCreateInput!) { bucketCreate(input: $input) { id name } }',
    variables: { input },
  }),
  parse: ({ body }) => {
    const { id, name } = z
      .object({ bucketCreate: railwayNamedResourceSchema })
      .parse(body).bucketCreate;
    return { id, name };
  },
});
