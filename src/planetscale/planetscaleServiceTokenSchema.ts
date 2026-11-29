import { z } from 'zod';

export const planetscaleServiceTokenSchema = z.object({ id: z.string(), token: z.string() });
export type PlanetScaleServiceToken = z.infer<typeof planetscaleServiceTokenSchema>;
