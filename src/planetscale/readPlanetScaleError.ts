import type { ApiErrorReading } from '@inixiative/api-client/http';
import { z } from 'zod';

const planetscaleErrorSchema = z.object({ code: z.string().optional(), message: z.string() });

// why: a branch whose cluster is still starting is refused with "still initializing" or "not ready" and no stable code.
export const readPlanetScaleError = (body: unknown): ApiErrorReading => {
  const parsed = planetscaleErrorSchema.safeParse(body);
  if (!parsed.success) return null;
  const message = parsed.data.message.toLowerCase();
  if (message.includes('still initializing') || message.includes('not ready'))
    return { code: 'provider_temporarily_unavailable', detail: parsed.data.message };
  return { detail: parsed.data.message };
};
