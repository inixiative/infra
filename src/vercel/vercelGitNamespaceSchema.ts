import { z } from 'zod';

export const vercelGitNamespaceSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  slug: z.string(),
  name: z.string().optional(),
  provider: z.string(),
  ownerType: z.string(),
});
export type VercelGitNamespace = z.infer<typeof vercelGitNamespaceSchema>;
