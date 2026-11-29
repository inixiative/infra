import { z } from 'zod';

export const planetscaleDatabaseSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  state: z.string(),
  kind: z.string().optional(),
  region: z.object({ slug: z.string(), display_name: z.string().optional() }),
  created_at: z.string(),
  updated_at: z.string(),
});
export type PlanetScaleDatabase = z.infer<typeof planetscaleDatabaseSchema>;
