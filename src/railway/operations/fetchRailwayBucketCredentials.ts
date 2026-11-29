import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import type { RailwayBucketCredentials } from '../railwayContracts.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

const credentialsSchema = z.object({
  accessKeyId: z.string().nullish(),
  bucketName: z.string().nullish(),
  endpoint: z.string(),
  region: z.string(),
  secretAccessKey: z.string(),
  urlStyle: z.string(),
});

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
  parse: ({ body }): RailwayBucketCredentials => {
    const credentials = z
      .object({ bucketS3Credentials: credentialsSchema.nullable() })
      .parse(body).bucketS3Credentials;
    // why: Railway answers before a new bucket's keys exist; the caller asks again later.
    if (!credentials?.bucketName || !credentials.accessKeyId) throw new ApiError('provider_failed');
    return {
      bucket: credentials.bucketName,
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
      region: credentials.region,
      endpoint: credentials.endpoint,
      urlStyle: credentials.urlStyle,
    };
  },
});
