import type { z } from 'zod';
import type { planetscaleOrganizationSchema } from './planetscaleOrganizationSchema.ts';

export type PlanetScaleOrganization = z.infer<typeof planetscaleOrganizationSchema>;
