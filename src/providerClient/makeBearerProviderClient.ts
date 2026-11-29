import type { ApiClient } from '@inixiative/api-client';
import { bearerAuth } from '@inixiative/api-client/operation';
import type { ProviderClientOptions } from './providerClientOptions.ts';
import { providerTokenSource } from './providerTokenSource.ts';

export const makeBearerProviderClient = (
  defaultBaseUrl: string,
  options: ProviderClientOptions,
): ApiClient => ({
  baseUrl: options.baseUrl ?? defaultBaseUrl,
  auth: bearerAuth(providerTokenSource(options)),
  send: options.send,
});
