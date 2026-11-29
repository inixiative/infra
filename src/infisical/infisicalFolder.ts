import type { z } from 'zod';
import type { infisicalFolderSchema } from './infisicalFolderSchema.ts';

export type InfisicalFolder = z.infer<typeof infisicalFolderSchema>;
