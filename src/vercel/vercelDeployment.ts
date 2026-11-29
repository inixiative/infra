import type { z } from 'zod';
import type { vercelDeploymentSchema } from './vercelDeploymentSchema.ts';

export type VercelDeployment = z.output<typeof vercelDeploymentSchema>;
