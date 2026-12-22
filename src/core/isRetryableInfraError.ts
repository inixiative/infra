import { ApiError } from '@inixiative/api-client';

const retryableCodes = [
  'provider_unreachable',
  'provider_timeout',
  'provider_rate_limited',
  'provider_temporarily_unavailable',
  'provider_invalid_response',
  'provider_empty_response',
];

export const isRetryableInfraError = (error: unknown) =>
  error instanceof ApiError &&
  (retryableCodes.includes(error.code) ||
    (error.code === 'provider_failed' && (error.providerStatus ?? 0) >= 500));
