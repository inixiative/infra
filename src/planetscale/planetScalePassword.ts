import type { z } from 'zod';
import type { planetscalePasswordSchema } from './planetscalePasswordSchema.ts';

export type PlanetScalePassword = z.infer<typeof planetscalePasswordSchema>;
