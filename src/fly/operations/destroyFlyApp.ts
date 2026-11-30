import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readFlyError } from '../readFlyError.ts';

export const destroyFlyApp = makeApiOperation({
  key: 'apps.destroy',
  idempotent: true,
  response: 'empty',
  readError: readFlyError,
  input: z.object({
    appName: z.string().min(1),
    force: z.boolean().optional(),
  }),
  toRequest: ({ appName, force }) => ({
    path: 'apps/:appName',
    headers: acceptJson,
    method: 'DELETE',
    params: { appName },
    ...(force ? { query: { force: 'true' } } : {}),
  }),
  parse: () => undefined,
});
