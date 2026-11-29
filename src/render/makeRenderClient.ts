import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { RENDER_API_URL } from './renderApiUrl.ts';

export const makeRenderClient = ({
  token,
  baseUrl = RENDER_API_URL,
  send,
}: {
  readonly token: ApiTokenSource;
  readonly baseUrl?: string;
  readonly send?: ApiSend;
}): ApiClient => ({ baseUrl, auth: bearerAuth(token), send });
