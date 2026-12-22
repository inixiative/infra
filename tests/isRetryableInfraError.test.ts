import { describe, expect, it } from 'bun:test';
import { ApiError } from '@inixiative/api-client';
import { isRetryableInfraError } from '../src/core/isRetryableInfraError.ts';

describe('isRetryableInfraError', () => {
  it('retries what the provider may answer differently next time', () => {
    for (const code of [
      'provider_unreachable',
      'provider_timeout',
      'provider_rate_limited',
      'provider_temporarily_unavailable',
      'provider_invalid_response',
      'provider_empty_response',
    ])
      expect(isRetryableInfraError(new ApiError(code))).toBe(true);
    expect(isRetryableInfraError(new ApiError('provider_failed', 502, null, null, 503))).toBe(true);
  });

  it('does not retry a refusal, a failed deploy or our own refusal', () => {
    expect(isRetryableInfraError(new ApiError('provider_failed', 502, null, null, 422))).toBe(
      false,
    );
    expect(isRetryableInfraError(new ApiError('provider_deploy_failed'))).toBe(false);
    expect(isRetryableInfraError(new ApiError('invalid_request', 400))).toBe(false);
    expect(isRetryableInfraError(new Error('boom'))).toBe(false);
  });
});
