import { makeBearerProviderClient } from '../providerClient/makeBearerProviderClient.ts';
import type { ProviderClientOptions } from '../providerClient/providerClientOptions.ts';
import { RESEND_API_URL } from './resendApiUrl.ts';

export const makeResendClient = (options: ProviderClientOptions) =>
  makeBearerProviderClient(RESEND_API_URL, options);
