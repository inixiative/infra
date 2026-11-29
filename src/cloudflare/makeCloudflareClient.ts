import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { CLOUDFLARE_API_URL } from './cloudflareApiUrl.ts';

export const makeCloudflareClient = (
  tokenSource: ApiTokenSource,
  { send, baseUrl = CLOUDFLARE_API_URL }: { send?: ApiSend; baseUrl?: string } = {},
): ApiClient => ({ baseUrl, auth: bearerAuth(tokenSource), send });
