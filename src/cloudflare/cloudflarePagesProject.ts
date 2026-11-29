import type { z } from 'zod';
import type { cloudflarePagesProjectSchema } from './cloudflarePagesProjectSchema.ts';

export type CloudflarePagesProject = z.infer<typeof cloudflarePagesProjectSchema>;
