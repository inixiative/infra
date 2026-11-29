import type { ApiErrorReading } from '@inixiative/api-client/http';
import { z } from 'zod';

const cloudflareErrorSchema = z.object({
  errors: z.array(z.object({ message: z.string() })).min(1),
});

export const readCloudflareError = (body: unknown): ApiErrorReading => {
  const parsed = cloudflareErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  return { detail: parsed.data.errors[0]?.message };
};
