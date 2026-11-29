import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { INFISICAL_API_URL } from './infisicalApiUrl.ts';

export const makeInfisicalClient = (
  tokenSource: ApiTokenSource,
  { send, baseUrl = INFISICAL_API_URL }: { send?: ApiSend; baseUrl?: string } = {},
): ApiClient => ({ baseUrl, auth: bearerAuth(tokenSource), send });
