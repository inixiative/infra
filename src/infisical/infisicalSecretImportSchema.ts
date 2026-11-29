import { z } from 'zod';

export const infisicalSecretImportSchema = z.object({
  id: z.string(),
  importPath: z.string(),
  importEnv: z.object({ slug: z.string() }),
});
