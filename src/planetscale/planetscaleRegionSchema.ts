import { z } from 'zod';

export const planetscaleRegionSchema = z.object({
  id: z.string().optional(),
  slug: z.string(),
  display_name: z.string(),
  enabled: z.boolean(),
});
export type PlanetScaleRegion = z.infer<typeof planetscaleRegionSchema>;
