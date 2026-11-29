import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { ensureTrailingSlash } from '../core/ensureTrailingSlash.ts';
import { RENDER_API_URL } from './renderApiUrl.ts';

export const makeRenderClient = ({
  token,
  baseUrl = RENDER_API_URL,
  send,
}: {
  readonly token: ApiTokenSource;
  readonly baseUrl?: string;
  readonly send?: ApiSend;
}): ApiClient => ({ baseUrl: ensureTrailingSlash(baseUrl), auth: bearerAuth(token), send });
