import type { ApiTokenSource } from '@inixiative/api-client/operation';
import type { ProviderClientOptions } from './providerClientOptions.ts';

export const providerTokenSource = (options: ProviderClientOptions): ApiTokenSource => {
  if ('token' in options) return async () => options.token;
  return options.tokenSource;
};
