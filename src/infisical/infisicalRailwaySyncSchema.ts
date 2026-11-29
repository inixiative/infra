import { z } from 'zod';

export const infisicalRailwaySyncSchema = z.object({
  id: z.string(),
  name: z.string(),
  environment: z.object({ slug: z.string() }).nullish(),
  folder: z.object({ path: z.string() }).nullish(),
  syncOptions: z.object({ disableSecretDeletion: z.boolean().optional() }).nullish(),
  destinationConfig: z
    .object({
      projectId: z.string().optional(),
      environmentId: z.string().optional(),
      serviceId: z.string().optional(),
    })
    .nullish(),
});
export type InfisicalRailwaySync = z.infer<typeof infisicalRailwaySyncSchema>;
