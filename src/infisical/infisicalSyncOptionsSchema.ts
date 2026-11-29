import { z } from 'zod';

export const infisicalSyncOptionsSchema = z.object({
  initialSyncBehavior: z.enum([
    'overwrite-destination',
    'import-prioritize-source',
    'import-prioritize-destination',
  ]),
  disableSecretDeletion: z.boolean().optional(),
});
