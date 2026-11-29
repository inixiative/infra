import { z } from 'zod';

export const cloudflareAccountSchema = z.object({ id: z.string(), name: z.string() });
