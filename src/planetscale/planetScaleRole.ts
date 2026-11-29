import type { z } from 'zod';
import type { planetscaleRoleSchema } from './planetscaleRoleSchema.ts';

export type PlanetScaleRole = z.infer<typeof planetscaleRoleSchema>;
