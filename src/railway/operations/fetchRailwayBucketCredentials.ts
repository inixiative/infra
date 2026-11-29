import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayBucketCredentialsSchema } from '../railwayBucketCredentialsSchema.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const fetchRailwayBucketCredentials = makeApiOperation({
  key: 'bucketCredentials.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    bucketId: z.string().min(1),
    environmentId: z.string().min(1),
    projectId: z.string().min(1),
  }),
  toRequest: (variables) => ({
    query:
      'query($bucketId: String!, $environmentId: String!, $projectId: String!) { bucketS3Credentials(bucketId: $bucketId, environmentId: $environmentId, projectId: $projectId) { accessKeyId bucketName endpoint region secretAccessKey urlStyle } }',
    variables,
  }),
  parse: ({ body }) => {
    const sets =
      z.object({ bucketS3Credentials: z.array(z.unknown()).nullish() }).parse(body)
        .bucketS3Credentials ?? [];
    if (sets.length > 1)
      throw new ApiError('conflict', 409, null, 'bucket has more than one credential set');
    const credentials = railwayBucketCredentialsSchema.safeParse(sets[0]);
    // why: Railway answers before a new bucket's keys exist; asking again later succeeds.
    if (!credentials.success) throw new ApiError('provider_temporarily_unavailable');
    return credentials.data;
  },
});
