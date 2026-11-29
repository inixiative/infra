import { ApiError } from '@inixiative/api-client';

export const ignoreNotFound = (error: unknown): void => {
  if (error instanceof ApiError && error.code === 'provider_not_found') return;
  throw error;
};
