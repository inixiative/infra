import { makeBearerProviderClient } from '../providerClient/makeBearerProviderClient.ts';
import type { ProviderClientOptions } from '../providerClient/providerClientOptions.ts';
import { CLOUDFLARE_API_URL } from './cloudflareApiUrl.ts';

export const makeCloudflareClient = (options: ProviderClientOptions) =>
  makeBearerProviderClient(CLOUDFLARE_API_URL, options);
