import type { z } from 'zod';
import type { vercelEnvironmentTargetSchema } from './vercelEnvironmentTargetSchema.ts';

export type VercelEnvironmentTarget = z.infer<typeof vercelEnvironmentTargetSchema>;
