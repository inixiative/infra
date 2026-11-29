import { z } from 'zod';

export const planetscaleServiceTokenSchema = z.object({ id: z.string(), token: z.string() });
