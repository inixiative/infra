import { readFile } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '@inixiative/api-client';
import { z } from 'zod';

const vercelCliDataDirectory = () => {
  if (platform() === 'darwin') return join(homedir(), 'Library/Application Support');
  if (platform() === 'win32') return process.env.APPDATA ?? join(homedir(), 'AppData/Roaming');
  return process.env.XDG_DATA_HOME ?? join(homedir(), '.local/share');
};

export const fetchVercelCliToken = async ({
  globalConfigDirectory = join(vercelCliDataDirectory(), 'com.vercel.cli'),
}: {
  globalConfigDirectory?: string;
} = {}) => {
  const authPath = join(globalConfigDirectory, 'auth.json');
  try {
    const auth = z
      .object({ token: z.string().min(1) })
      .parse(JSON.parse(await readFile(authPath, 'utf8')));
    return auth.token;
  } catch {
    throw new ApiError('provider_authentication_expired', 401);
  }
};
