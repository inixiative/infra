import type { GraphqlError } from '@inixiative/api-client/graphql';

const codeByExtension: Readonly<Record<string, string>> = {
  UNAUTHENTICATED: 'provider_authentication_expired',
  UNAUTHORIZED: 'provider_authentication_expired',
  FORBIDDEN: 'provider_access_denied',
  NOT_FOUND: 'provider_not_found',
  TOO_MANY_REQUESTS: 'provider_rate_limited',
  RATE_LIMITED: 'provider_rate_limited',
  BAD_USER_INPUT: 'invalid_request',
  GRAPHQL_VALIDATION_FAILED: 'invalid_request',
  CONFLICT: 'provider_failed',
  INTERNAL_SERVER_ERROR: 'provider_temporarily_unavailable',
};

export const railwayGraphqlErrorCode = ({ message = '', extensions }: GraphqlError) => {
  const text = message.toLowerCase();
  // why: Railway reports throttling and bad tokens as BAD_USER_INPUT, so the message wins for those.
  if (text.includes('rate limit') || text.includes('too quickly')) return 'provider_rate_limited';
  if (text.includes('not authorized') || text.includes('unauthorized'))
    return 'provider_authentication_expired';
  const byExtension = codeByExtension[String(extensions?.code ?? '').toUpperCase()];
  if (byExtension) return byExtension;
  if (text.includes('not found')) return 'provider_not_found';
  if (text.includes('bad user input') || text.includes('invalid')) return 'invalid_request';
  if (text.includes('already exists') || text.includes('conflict')) return 'provider_failed';
  // why: Railway's internal and unexplained errors pass on retry, as main's provider_unavailable did.
  return 'provider_temporarily_unavailable';
};
