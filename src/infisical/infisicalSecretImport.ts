import type { z } from 'zod';
import type { infisicalSecretImportSchema } from './infisicalSecretImportSchema.ts';

export type InfisicalSecretImport = z.infer<typeof infisicalSecretImportSchema>;
