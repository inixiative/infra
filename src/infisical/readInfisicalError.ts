import type { ApiErrorReading } from '@inixiative/api-client/http';
import { z } from 'zod';

const infisicalErrorSchema = z.object({ message: z.string() });

export const readInfisicalError = (body: unknown): ApiErrorReading => {
  const parsed = infisicalErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  return { detail: parsed.data.message };
};
