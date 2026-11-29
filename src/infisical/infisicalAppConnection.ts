import type { z } from 'zod';
import type { infisicalAppConnectionSchema } from './infisicalAppConnectionSchema.ts';

export type InfisicalAppConnection = z.infer<typeof infisicalAppConnectionSchema>;
