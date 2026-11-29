import { z } from 'zod';

export const vercelTeamSchema = z.object({ id: z.string(), name: z.string(), slug: z.string() });
