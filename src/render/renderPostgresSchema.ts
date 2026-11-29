import { z } from 'zod';

export const renderPostgresSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  status: z.string(),
});
