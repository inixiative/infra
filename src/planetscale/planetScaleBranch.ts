import type { z } from 'zod';
import type { planetscaleBranchSchema } from './planetscaleBranchSchema.ts';

export type PlanetScaleBranch = z.infer<typeof planetscaleBranchSchema>;
