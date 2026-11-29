import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { VERCEL_API_URL } from './vercelApiUrl.ts';

export const makeVercelClient = (
  tokenSource: ApiTokenSource,
  { send, baseUrl = VERCEL_API_URL }: { send?: ApiSend; baseUrl?: string } = {},
): ApiClient => ({ baseUrl, auth: bearerAuth(tokenSource), send });
