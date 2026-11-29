import type { ApiSend } from '@inixiative/api-client';
import type { ApiTokenSource } from '@inixiative/api-client/operation';

export type ProviderClientOptions = { baseUrl?: string; send?: ApiSend } & (
  | { token: string }
  | { tokenSource: ApiTokenSource }
);
