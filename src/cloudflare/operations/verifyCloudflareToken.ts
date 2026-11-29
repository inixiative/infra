import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readCloudflareError } from '../readCloudflareError.ts';
import { readCloudflareResult } from '../readCloudflareResult.ts';

export const verifyCloudflareToken = makeApiOperation({
  key: 'tokens.verify',
  idempotent: true,
  response: 'json',
  readError: readCloudflareError,
  meta: { name: 'Verify a Cloudflare API token', resourceKind: 'token' },
  input: z.object({}),
  toRequest: () => ({ path: 'user/tokens/verify' }),
  parse: (response) =>
    readCloudflareResult(response, z.object({ id: z.string(), status: z.string() })),
});
