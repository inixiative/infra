import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyVolumeSchema } from '../flyVolumeSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const fetchFlyVolumes = makeApiOperation({
  key: 'volumes.list',
  idempotent: true,
  response: 'json',
  readError: readFlyError,
  input: z.object({ appName: z.string().min(1) }),
  toRequest: ({ appName }) => ({
    path: 'apps/:appName/volumes',
    headers: acceptJson,
    params: { appName },
  }),
  parse: ({ body }) => z.array(flyVolumeSchema).parse(body),
});
