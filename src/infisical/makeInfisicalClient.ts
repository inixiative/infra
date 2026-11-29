import { makeBearerProviderClient } from '../providerClient/makeBearerProviderClient.ts';
import type { ProviderClientOptions } from '../providerClient/providerClientOptions.ts';
import { INFISICAL_API_URL } from './infisicalApiUrl.ts';

export const makeInfisicalClient = (options: ProviderClientOptions) =>
  makeBearerProviderClient(INFISICAL_API_URL, options);
