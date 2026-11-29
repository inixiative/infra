import { z } from 'zod';

export const vercelEnvironmentTarget = z.enum(['production', 'preview', 'development']);
export type VercelEnvironmentTarget = z.infer<typeof vercelEnvironmentTarget>;
