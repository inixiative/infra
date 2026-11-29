import { z } from 'zod';

export const infisicalAppConnectionSchema = z.object({ id: z.string(), name: z.string() });
