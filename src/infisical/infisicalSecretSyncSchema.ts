import { z } from 'zod';

export const infisicalSecretSyncSchema = z.object({
  id: z.string(),
  name: z.string(),
  environment: z.object({ slug: z.string() }).nullish(),
  folder: z.object({ path: z.string() }).nullish(),
  syncOptions: z.object({ disableSecretDeletion: z.boolean().optional() }).nullish(),
});
