import { ApiError } from '@inixiative/api-client';
import type { ApiResponse } from '@inixiative/api-client/operation';
import { z } from 'zod';

const cloudflareEnvelopeSchema = z.object({
  success: z.boolean(),
  result: z.unknown(),
  errors: z.array(z.object({ code: z.number().optional(), message: z.string() })).default([]),
});

export const readCloudflareResult = <Result extends z.ZodType>(
  { status, body }: ApiResponse,
  result: Result,
): z.infer<Result> => {
  const envelope = cloudflareEnvelopeSchema.parse(body);
  if (!envelope.success)
    throw new ApiError('provider_failed', status, null, envelope.errors[0]?.message ?? null);
  return result.parse(envelope.result);
};
