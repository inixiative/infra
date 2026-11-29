import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { FLY_MACHINES_API_URL } from './flyMachinesApiUrl.ts';

export const makeFlyClient = ({
  token,
  baseUrl = FLY_MACHINES_API_URL,
  send,
}: {
  readonly token: ApiTokenSource;
  readonly baseUrl?: string;
  readonly send?: ApiSend;
}): ApiClient => ({ baseUrl, auth: bearerAuth(token), send });
