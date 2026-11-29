import { z } from 'zod';

export const vercelProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  framework: z.string().nullish(),
  rootDirectory: z.string().nullish(),
});
export type VercelProject = z.infer<typeof vercelProjectSchema>;
