import { ApiError } from '@inixiative/api-client';
import { firecrackerIdSchema } from './firecrackerIdSchema.ts';

export const firecrackerId = (value: string): string => {
  if (!firecrackerIdSchema.safeParse(value).success) throw new ApiError('invalid_request', 400);
  return value;
};
