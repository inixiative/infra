import type { z } from 'zod';
import type { vercelProjectSchema } from './vercelProjectSchema.ts';

export type VercelProject = z.infer<typeof vercelProjectSchema>;
