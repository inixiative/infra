import { z } from 'zod';

export const planetscalePageInput = {
  page: z.number().int().positive().optional(),
  perPage: z.number().int().positive().max(100).optional(),
};
