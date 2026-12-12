import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { flyVolumeSchema } from '../flyVolumeSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const createFlyVolume = makeApiOperation({
  key: 'volumes.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'json',
  readError: readFlyError,
  input: z.object({
    appName: z.string().min(1),
    name: z.string().regex(/^[a-z][a-z0-9_]*$/),
    region: z.string().regex(/^[a-z]{3}$/),
    sizeGb: z.int().positive(),
  }),
  toRequest: ({ appName, name, region, sizeGb }) => ({
    path: 'apps/:appName/volumes',
    headers: acceptJson,
    params: { appName },
    method: 'POST',
    body: { name, region, size_gb: sizeGb, encrypted: true },
  }),
  parse: ({ body }) => flyVolumeSchema.parse(body),
});
