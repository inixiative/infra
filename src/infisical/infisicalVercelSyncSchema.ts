import { z } from 'zod';
import { infisicalSecretSyncSchema } from './infisicalSecretSyncSchema.ts';

export const infisicalVercelSyncSchema = infisicalSecretSyncSchema.extend({
  destinationConfig: z
    .object({
      app: z.string().optional(),
      env: z.string().optional(),
      branch: z.string().nullish(),
      teamId: z.string().optional(),
    })
    .nullish(),
});
