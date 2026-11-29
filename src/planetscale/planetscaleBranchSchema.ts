import { z } from 'zod';

export const planetscaleBranchSchema = z.object({
  id: z.string(),
  name: z.string(),
  state: z.string().optional(),
  ready: z.boolean(),
  production: z.boolean(),
  parent_branch: z.string().nullish(),
  region: z.object({ slug: z.string() }).optional(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type PlanetScaleBranch = z.infer<typeof planetscaleBranchSchema>;
