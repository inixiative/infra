import type { z } from 'zod';
import type { cloudflarePagesEnvVarsSchema } from './cloudflarePagesEnvVarsSchema.ts';

export type CloudflarePagesEnvVars = z.infer<typeof cloudflarePagesEnvVarsSchema>;
