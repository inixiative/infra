import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ApiError } from '@inixiative/api-client';

const execFileAsync = promisify(execFile);
const isMissingCommand = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT';

export const runCliCommand = async (command: string, args: string[]) => {
  try {
    const { stdout } = await execFileAsync(command, args, { encoding: 'utf8', timeout: 15_000 });
    return stdout;
  } catch (error) {
    if (isMissingCommand(error)) throw new ApiError('cli_not_installed', 500, null, command);
    throw new ApiError('provider_authentication_expired', 401);
  }
};
