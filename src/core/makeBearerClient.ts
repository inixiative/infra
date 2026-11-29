import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';

export const makeBearerClient = ({
  baseUrl,
  token,
  send,
}: {
  readonly baseUrl: string;
  readonly token: ApiTokenSource;
  readonly send?: ApiSend;
}): ApiClient => ({ baseUrl, auth: bearerAuth(token), send });
