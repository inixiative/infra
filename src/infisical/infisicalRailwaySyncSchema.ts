import { z } from 'zod';
import { infisicalSecretSyncSchema } from './infisicalSecretSyncSchema.ts';

export const infisicalRailwaySyncSchema = infisicalSecretSyncSchema.extend({
  destinationConfig: z
    .object({
      projectId: z.string().optional(),
      environmentId: z.string().optional(),
      serviceId: z.string().optional(),
    })
    .nullish(),
});
