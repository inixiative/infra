import type { ApiClient } from '@inixiative/api-client';
import { bearerAuth, headerAuth } from '@inixiative/api-client/operation';
import type { ProviderClientOptions } from '../providerClient/providerClientOptions.ts';
import { providerTokenSource } from '../providerClient/providerTokenSource.ts';
import { PLANETSCALE_API_URL } from './planetscaleApiUrl.ts';

export const makePlanetScaleClient = (
  options: ProviderClientOptions & { serviceTokenId?: string },
): ApiClient => {
  const token = providerTokenSource(options);
  const { serviceTokenId } = options;
  return {
    baseUrl: options.baseUrl ?? PLANETSCALE_API_URL,
    // why: a service token with its id goes as `<id>:<token>`; a CLI login or newer service token as Bearer (planetscale.com/docs/api/reference/create_role).
    auth: serviceTokenId
      ? headerAuth('Authorization', async () => `${serviceTokenId}:${await token()}`)
      : bearerAuth(token),
    send: options.send,
  };
};
