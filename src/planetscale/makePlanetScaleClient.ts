import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth, headerAuth } from '@inixiative/api-client/operation';
import { PLANETSCALE_API_URL } from './planetscaleApiUrl.ts';

export const makePlanetScaleClient = (
  tokenSource: ApiTokenSource,
  {
    send,
    baseUrl = PLANETSCALE_API_URL,
    serviceTokenId,
  }: { send?: ApiSend; baseUrl?: string; serviceTokenId?: string } = {},
): ApiClient => ({
  baseUrl,
  // why: a service token with its id goes as `<id>:<token>`; a CLI login or newer service token as Bearer (planetscale.com/docs/api/reference/create_role).
  auth: serviceTokenId
    ? headerAuth('Authorization', async () => `${serviceTokenId}:${await tokenSource()}`)
    : bearerAuth(tokenSource),
  send,
});
