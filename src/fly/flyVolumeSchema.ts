import { z } from 'zod';

export const flyVolumeSchema = z.object({
  id: z.string().regex(/^vol_[a-z0-9]+$/),
  name: z.string().min(1),
  state: z.string().min(1),
  region: z.string().min(1),
  size_gb: z.int().positive(),
  encrypted: z.boolean(),
  attached_machine_id: z.string().nullish(),
});
