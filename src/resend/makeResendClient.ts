import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { RESEND_API_URL } from './resendApiUrl.ts';

export const makeResendClient = (
  tokenSource: ApiTokenSource,
  { send, baseUrl = RESEND_API_URL }: { send?: ApiSend; baseUrl?: string } = {},
): ApiClient => ({ baseUrl, auth: bearerAuth(tokenSource), send });
