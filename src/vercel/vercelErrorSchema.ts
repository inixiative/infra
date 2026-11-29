import { z } from 'zod';

export const vercelErrorSchema = z.object({
  error: z.object({
    code: z.string().optional(),
    message: z.string().optional(),
    action: z.string().optional(),
  }),
});
