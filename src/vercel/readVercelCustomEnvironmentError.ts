import type { ApiErrorReading } from '@inixiative/api-client/http';
import { vercelErrorSchema } from './vercelErrorSchema.ts';

// why: the Hobby plan refuses a custom environment with "Cannot create more than…", and Vercel gives it no stable code.
export const readVercelCustomEnvironmentError = (body: unknown): ApiErrorReading => {
  const parsed = vercelErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  const { message } = parsed.data.error;
  if (message?.includes('Cannot create more than'))
    return { code: 'vercel_custom_environment_limit', detail: message };
  return { detail: message };
};
