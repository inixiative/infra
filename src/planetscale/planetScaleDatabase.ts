import type { z } from 'zod';
import type { planetscaleDatabaseSchema } from './planetscaleDatabaseSchema.ts';

export type PlanetScaleDatabase = z.infer<typeof planetscaleDatabaseSchema>;
