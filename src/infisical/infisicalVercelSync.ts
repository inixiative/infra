import type { z } from 'zod';
import type { infisicalVercelSyncSchema } from './infisicalVercelSyncSchema.ts';

export type InfisicalVercelSync = z.infer<typeof infisicalVercelSyncSchema>;
