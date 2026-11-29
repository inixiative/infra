import { makeBearerProviderClient } from '../providerClient/makeBearerProviderClient.ts';
import type { ProviderClientOptions } from '../providerClient/providerClientOptions.ts';
import { VERCEL_API_URL } from './vercelApiUrl.ts';

export const makeVercelClient = (options: ProviderClientOptions) =>
  makeBearerProviderClient(VERCEL_API_URL, options);
