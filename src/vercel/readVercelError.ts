import type { ApiErrorReading } from '@inixiative/api-client/http';
import { vercelErrorSchema } from './vercelErrorSchema.ts';

export const readVercelError = (body: unknown): ApiErrorReading => {
  const parsed = vercelErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  return { detail: parsed.data.error.message };
};
