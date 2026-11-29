import type { ApiErrorReading } from '@inixiative/api-client/http';
import { z } from 'zod';

const resendErrorSchema = z.object({ message: z.string() });

export const readResendError = (body: unknown): ApiErrorReading => {
  const parsed = resendErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  return { detail: parsed.data.message };
};
