import { z } from 'zod';

export const railwayPageInputSchema = z.object({
  after: z.string().min(1).optional(),
  first: z.number().int().min(1).max(100).optional(),
});
