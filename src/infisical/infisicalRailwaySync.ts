import type { z } from 'zod';
import type { infisicalRailwaySyncSchema } from './infisicalRailwaySyncSchema.ts';

export type InfisicalRailwaySync = z.infer<typeof infisicalRailwaySyncSchema>;
