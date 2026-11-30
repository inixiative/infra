import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyAppSchema } from '../flyAppSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const fetchFlyApp = makeApiOperation({
  key: 'apps.read',
  idempotent: true,
  readableStatuses: [404],
  response: 'json',
  readError: readFlyError,
  input: z.object({ appName: z.string().min(1) }),
  toRequest: ({ appName }) => ({
    path: 'apps/:appName',
    headers: acceptJson,
    params: { appName },
  }),
  parse: ({ status, body }) => (status === 404 ? null : flyAppSchema.parse(body)),
});
