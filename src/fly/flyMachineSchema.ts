import { z } from 'zod';

export const flyMachineSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  state: z.string(),
  region: z.string().optional(),
  instance_id: z.string().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
  config: z
    .object({
      image: z.string().optional(),
      guest: z
        .object({
          cpu_kind: z.string().optional(),
          cpus: z.number().optional(),
          memory_mb: z.number().optional(),
        })
        .optional(),
      metadata: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
  events: z
    .array(z.object({ type: z.string(), status: z.string(), timestamp: z.number() }))
    .optional(),
});
