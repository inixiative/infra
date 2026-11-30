import { z } from 'zod';
import type { FlyApp } from './flyContracts.ts';

export const flyAppSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    network: z.string().optional(),
    status: z.string().optional(),
    machine_count: z.number().int().nonnegative().optional(),
    volume_count: z.number().int().nonnegative().optional(),
    organization: z.object({ name: z.string(), slug: z.string() }).optional(),
  })
  .transform(
    ({ machine_count, volume_count, ...rest }): FlyApp => ({
      ...rest,
      ...(machine_count !== undefined ? { machineCount: machine_count } : {}),
      ...(volume_count !== undefined ? { volumeCount: volume_count } : {}),
    }),
  );
