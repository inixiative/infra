import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { cloudflareAccountSchema } from '../cloudflareAccountSchema.ts';
import { readCloudflareError } from '../readCloudflareError.ts';
import { readCloudflareResult } from '../readCloudflareResult.ts';

export const fetchCloudflareAccounts = makeApiOperation({
  key: 'accounts.list',
  idempotent: true,
  response: 'json',
  readError: readCloudflareError,
  meta: { name: 'List the Cloudflare accounts a token can see', resourceKind: 'account' },
  input: z.object({
    page: z.number().int().positive().optional(),
    perPage: z.number().int().min(5).max(50).optional(),
  }),
  toRequest: ({ page, perPage = 50 }) => ({
    path: 'accounts',
    query: { per_page: perPage, ...(page ? { page } : {}) },
  }),
  parse: (response) => readCloudflareResult(response, z.array(cloudflareAccountSchema)),
});
