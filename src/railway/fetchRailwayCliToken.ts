import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '@inixiative/api-client';
import { z } from 'zod';
import { runCliCommand } from '../cli/runCliCommand.ts';

const railwayCliConfigSchema = z.object({
  user: z
    .object({
      token: z.string().nullish(),
      accessToken: z.string().nullish(),
      tokenExpiresAt: z.number().nullish(),
    })
    .optional(),
});

const readStoredLogin = async (configPath: string, nowMs: number) => {
  try {
    const { user } = railwayCliConfigSchema.parse(JSON.parse(await readFile(configPath, 'utf8')));
    if (user?.accessToken) {
      const isExpiring =
        typeof user.tokenExpiresAt === 'number' && nowMs / 1000 >= user.tokenExpiresAt - 60;
      return { token: user.accessToken, isExpiring };
    }
    if (user?.token) return { token: user.token, isExpiring: false };
    return null;
  } catch {
    return null;
  }
};

// why: Railway rotates the OAuth refresh token on every use and revokes the grant on reuse, so only the CLI, under its own lock, may refresh the login it stores.
export const fetchRailwayCliToken = async ({
  configPath = join(homedir(), '.railway/config.json'),
  command = 'railway',
  now = Date.now,
}: {
  configPath?: string;
  command?: string;
  now?: () => number;
} = {}) => {
  const stored = await readStoredLogin(configPath, now());
  if (stored && !stored.isExpiring) return stored.token;
  await runCliCommand(command, ['whoami', '--json']);
  const refreshed = await readStoredLogin(configPath, now());
  if (!refreshed || refreshed.isExpiring)
    throw new ApiError('provider_authentication_expired', 401);
  return refreshed.token;
};
