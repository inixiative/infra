import type { z } from 'zod';
import type { infisicalEnvironmentSchema } from './infisicalEnvironmentSchema.ts';

export type InfisicalEnvironment = z.infer<typeof infisicalEnvironmentSchema>;
