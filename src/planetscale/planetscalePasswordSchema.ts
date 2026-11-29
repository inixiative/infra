import { z } from 'zod';

export const planetscalePasswordSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string().optional(),
  plain_text: z.string().optional(),
  access_host_url: z.string().optional(),
  role: z.string().optional(),
});
export type PlanetScalePassword = z.infer<typeof planetscalePasswordSchema>;
