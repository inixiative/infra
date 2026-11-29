import { z } from 'zod';

export const infisicalSecretSyncSchema = z.object({
  id: z.string(),
  name: z.string(),
  projectId: z.string().optional(),
  connectionId: z.string().optional(),
  isAutoSyncEnabled: z.boolean().optional(),
  syncStatus: z.string().nullish(),
  lastSyncedAt: z.string().nullish(),
  environment: z.object({ slug: z.string() }).nullish(),
  folder: z.object({ path: z.string() }).nullish(),
  syncOptions: z.object({ disableSecretDeletion: z.boolean().optional() }).nullish(),
});
