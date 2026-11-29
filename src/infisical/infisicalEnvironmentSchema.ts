import { z } from 'zod';

export const infisicalEnvironmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
});
export type InfisicalEnvironment = z.infer<typeof infisicalEnvironmentSchema>;
