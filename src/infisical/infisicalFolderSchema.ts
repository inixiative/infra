import { z } from 'zod';

export const infisicalFolderSchema = z.object({ id: z.string(), name: z.string() });
