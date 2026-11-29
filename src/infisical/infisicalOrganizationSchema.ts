import { z } from 'zod';

export const infisicalOrganizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
});
export type InfisicalOrganization = z.infer<typeof infisicalOrganizationSchema>;
