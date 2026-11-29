import { z } from 'zod';

export const planetscaleOrganizationSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
});
export type PlanetScaleOrganization = z.infer<typeof planetscaleOrganizationSchema>;
