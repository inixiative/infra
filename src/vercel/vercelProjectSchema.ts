import { z } from 'zod';

export const vercelProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  accountId: z.string().optional(),
  framework: z.string().nullish(),
  rootDirectory: z.string().nullish(),
  link: z.object({ productionBranch: z.string().nullish() }).nullish(),
});
