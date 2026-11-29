import { z } from 'zod';

export const vercelEnvironmentTargetSchema = z.enum(['production', 'preview', 'development']);
