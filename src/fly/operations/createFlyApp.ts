import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { readFlyError } from '../readFlyError.ts';

export const createFlyApp = makeApiOperation({
  key: 'apps.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'empty',
  readError: readFlyError,
  input: z.object({
    appName: z.string().min(1),
    orgSlug: z.string().min(1),
    network: z.string().min(1).optional(),
    enableSubdomains: z.boolean().optional(),
  }),
  toRequest: ({ appName, orgSlug, network, enableSubdomains }) => ({
    path: 'apps',
    headers: acceptJson,
    method: 'POST',
    body: {
      app_name: appName,
      org_slug: orgSlug,
      ...(network !== undefined ? { network } : {}),
      ...(enableSubdomains !== undefined ? { enable_subdomains: enableSubdomains } : {}),
    },
  }),
  parse: () => undefined,
});
