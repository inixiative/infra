import { z } from 'zod';
import { railwayTemplateConfigSchema } from './railwayTemplateConfigSchema.ts';

export const railwayTemplateSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  serializedConfig: railwayTemplateConfigSchema.nullish(),
});
