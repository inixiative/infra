import type { z } from 'zod';
import type { infisicalProjectSchema } from './infisicalProjectSchema.ts';

export type InfisicalProject = z.infer<typeof infisicalProjectSchema>;
