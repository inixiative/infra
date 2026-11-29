import { z } from 'zod';

export const cloudflarePagesEnvVarsSchema = z.record(
  z.string().min(1),
  z.object({ value: z.string(), type: z.enum(['plain_text', 'secret_text']) }),
);
export type CloudflarePagesEnvVars = z.infer<typeof cloudflarePagesEnvVarsSchema>;
