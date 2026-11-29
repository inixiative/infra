import type { z } from 'zod';
import type { planetscaleRegionSchema } from './planetscaleRegionSchema.ts';

export type PlanetScaleRegion = z.infer<typeof planetscaleRegionSchema>;
