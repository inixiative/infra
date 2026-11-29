import { z } from 'zod';

export const railwayBucketCredentialsSchema = z
  .object({
    accessKeyId: z.string().min(1),
    bucketName: z.string().min(1),
    endpoint: z.string(),
    region: z.string(),
    secretAccessKey: z.string(),
    urlStyle: z.string(),
  })
  .transform(({ bucketName, ...rest }) => ({ bucket: bucketName, ...rest }));
