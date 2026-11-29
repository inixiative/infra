import { z } from 'zod';

export const vercelTeamSchema = z.object({ id: z.string(), name: z.string(), slug: z.string() });
export type VercelTeam = z.infer<typeof vercelTeamSchema>;
