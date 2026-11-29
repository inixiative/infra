import { z } from 'zod';

export const infisicalSecretSchema = z.object({ secretKey: z.string(), secretValue: z.string() });
