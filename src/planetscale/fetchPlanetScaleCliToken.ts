import { readFile } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '@inixiative/api-client';
import { runCliCommand } from '../providerClient/runCliCommand.ts';

const readMacKeychainToken = async () => {
  if (platform() !== 'darwin') return '';
  try {
    const token = await runCliCommand('security', [
      'find-generic-password',
      '-s',
      'pscale',
      '-a',
      'access-token',
      '-w',
    ]);
    return token.trim();
  } catch {
    return '';
  }
};

const readTokenFile = async () => {
  try {
    return (await readFile(join(homedir(), '.config/planetscale/access-token'), 'utf8')).trim();
  } catch {
    return '';
  }
};

// why: pscale keeps its login in the OS keyring (service `pscale`, key `access-token`), else in ~/.config/planetscale/access-token (planetscale/cli internal/config/config.go).
export const fetchPlanetScaleCliToken = async () => {
  const token = (await readMacKeychainToken()) || (await readTokenFile());
  if (!token) throw new ApiError('provider_authentication_expired', 401);
  return token;
};
