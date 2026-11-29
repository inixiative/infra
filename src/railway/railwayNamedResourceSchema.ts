import { z } from 'zod';

export const railwayNamedResourceSchema = z.object({ id: z.string().min(1), name: z.string() });
