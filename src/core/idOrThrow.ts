import { ApiError } from '@inixiative/api-client';

export const idOrThrow = (value: string | undefined): string => {
  if (!value?.trim()) throw new ApiError('invalid_request', 400);
  return value;
};
