import type { z } from 'zod';
import type { planetscaleServiceTokenSchema } from './planetscaleServiceTokenSchema.ts';

export type PlanetScaleServiceToken = z.infer<typeof planetscaleServiceTokenSchema>;
