import { z } from 'zod';

export const infisicalVercelSyncSchema = z.object({
  id: z.string(),
  name: z.string(),
  environment: z.object({ slug: z.string() }).nullish(),
  folder: z.object({ path: z.string() }).nullish(),
  syncOptions: z.object({ disableSecretDeletion: z.boolean().optional() }).nullish(),
  destinationConfig: z
    .object({
      app: z.string().optional(),
      env: z.string().optional(),
      branch: z.string().nullish(),
      teamId: z.string().optional(),
    })
    .nullish(),
});
export type InfisicalVercelSync = z.infer<typeof infisicalVercelSyncSchema>;
