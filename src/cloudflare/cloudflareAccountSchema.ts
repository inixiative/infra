import { z } from 'zod';

export const cloudflareAccountSchema = z.object({ id: z.string(), name: z.string() });
export type CloudflareAccount = z.infer<typeof cloudflareAccountSchema>;
