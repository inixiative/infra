import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { RAILWAY_API_URL } from './railwayApiUrl.ts';

export const makeRailwayClient = ({
  token,
  baseUrl = RAILWAY_API_URL,
  send,
}: {
  readonly token: ApiTokenSource;
  readonly baseUrl?: string;
  readonly send?: ApiSend;
}): ApiClient => ({ baseUrl, auth: bearerAuth(token), send });
