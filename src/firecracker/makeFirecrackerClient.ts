import type { ApiClient, ApiSend } from '@inixiative/api-client';
import { type ApiTokenSource, bearerAuth } from '@inixiative/api-client/operation';
import { ensureTrailingSlash } from '../core/ensureTrailingSlash.ts';
import { makeUnixSocketSend } from '../core/makeUnixSocketSend.ts';
import { FIRECRACKER_DEFAULT_BASE_URL } from './firecrackerDefaultBaseUrl.ts';

export const makeFirecrackerClient = (
  connection:
    | { readonly socketPath: string; readonly token?: ApiTokenSource }
    | { readonly baseUrl: string; readonly token?: ApiTokenSource; readonly send?: ApiSend },
): ApiClient => {
  const auth = connection.token ? bearerAuth(connection.token) : undefined;
  if ('socketPath' in connection)
    return {
      baseUrl: FIRECRACKER_DEFAULT_BASE_URL,
      auth,
      send: makeUnixSocketSend(connection.socketPath),
    };
  return { baseUrl: ensureTrailingSlash(connection.baseUrl), auth, send: connection.send };
};
