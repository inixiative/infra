import { z } from 'zod';
import { infisicalEnvironmentSchema } from './infisicalEnvironmentSchema.ts';

export const infisicalProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  orgId: z.string().optional(),
  environments: z.array(infisicalEnvironmentSchema).default([]),
});
export type InfisicalProject = z.infer<typeof infisicalProjectSchema>;
