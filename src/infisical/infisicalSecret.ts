import type { z } from 'zod';
import type { infisicalSecretSchema } from './infisicalSecretSchema.ts';

export type InfisicalSecret = z.infer<typeof infisicalSecretSchema>;
