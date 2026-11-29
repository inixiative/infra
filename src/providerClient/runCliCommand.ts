import { execFile } from 'node:child_process';
import { ApiError } from '@inixiative/api-client';

export const runCliCommand = (command: string, args: string[]) =>
  new Promise<string>((resolve, reject) => {
    execFile(command, args, { encoding: 'utf8', timeout: 15_000 }, (error, stdout) => {
      if (error) reject(new ApiError('provider_authentication_expired', 401));
      else resolve(stdout);
    });
  });
