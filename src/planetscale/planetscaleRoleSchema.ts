import { z } from 'zod';

export const planetscaleRoleSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string(),
  password: z.string().nullish(),
  access_host_url: z.string(),
  database_name: z.string().nullish(),
});
export type PlanetScaleRole = z.infer<typeof planetscaleRoleSchema>;
