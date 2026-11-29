import { z } from 'zod';

export const cloudflarePagesProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  subdomain: z.string(),
  domains: z.array(z.string()),
  production_branch: z.string().optional(),
  source: z
    .object({
      type: z.string(),
      config: z.object({
        owner: z.string(),
        repo_name: z.string(),
        production_branch: z.string(),
      }),
    })
    .nullish(),
});
export type CloudflarePagesProject = z.infer<typeof cloudflarePagesProjectSchema>;
