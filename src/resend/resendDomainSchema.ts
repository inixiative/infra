import { z } from 'zod';

export const resendDomainSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  region: z.string(),
  created_at: z.string(),
  records: z
    .array(
      z.object({
        record: z.string(),
        name: z.string(),
        type: z.string(),
        ttl: z.string(),
        status: z.string(),
        value: z.string(),
        priority: z.number().optional(),
      }),
    )
    .default([]),
});
export type ResendDomain = z.infer<typeof resendDomainSchema>;
