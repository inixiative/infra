import { ApiError } from '@inixiative/api-client';
import { runCliCommand } from '../providerClient/runCliCommand.ts';

// why: a logged-in CLI keeps its user token in the OS keychain; `infisical user get token` is the only way to read it.
export const fetchInfisicalCliToken = async ({
  command = 'infisical',
}: {
  command?: string;
} = {}) => {
  const output = await runCliCommand(command, ['user', 'get', 'token']);
  const token = /Token: (\S+)/.exec(output)?.[1];
  if (!token) throw new ApiError('provider_authentication_expired', 401);
  return token;
};
