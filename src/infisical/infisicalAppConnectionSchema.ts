import { z } from 'zod';

export const infisicalAppConnectionSchema = z.object({ id: z.string(), name: z.string() });
export type InfisicalAppConnection = z.infer<typeof infisicalAppConnectionSchema>;
