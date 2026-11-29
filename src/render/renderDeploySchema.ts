import { z } from 'zod';

export const renderDeploySchema = z.object({ id: z.string().optional(), status: z.string() });
