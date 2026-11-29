import type { z } from 'zod';
import type { vercelTeamSchema } from './vercelTeamSchema.ts';

export type VercelTeam = z.infer<typeof vercelTeamSchema>;
