import type { z } from 'zod';
import type { cloudflareAccountSchema } from './cloudflareAccountSchema.ts';

export type CloudflareAccount = z.infer<typeof cloudflareAccountSchema>;
