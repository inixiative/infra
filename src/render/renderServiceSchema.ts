import { z } from 'zod';

export const renderServiceSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  ownerId: z.string().optional(),
  suspended: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  serviceDetails: z
    .object({
      url: z.string().nullish(),
      region: z.string().optional(),
      plan: z.string().optional(),
    })
    .optional(),
});
