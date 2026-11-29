import { z } from 'zod';

export const firecrackerInstanceSchema = z.object({
  id: z.string(),
  state: z.string(),
  vmm_version: z.string(),
  app_name: z.string().optional(),
});
