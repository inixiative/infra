import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderServiceSchema } from '../renderServiceSchema.ts';

export const createRenderService = makeApiOperation({
  key: 'services.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'json',
  readError: readRenderError,
  input: z.object({
    type: z.enum(['web_service', 'background_worker']),
    name: z.string().min(1),
    ownerId: z.string().min(1),
    image: z.object({ ownerId: z.string().min(1), imagePath: z.string().min(1) }),
    envVars: z.array(z.object({ key: z.string().min(1), value: z.string() })),
    serviceDetails: z.object({
      runtime: z.literal('image'),
      plan: z.string().min(1),
      region: z.string().min(1),
      healthCheckPath: z.string().optional(),
      disk: z
        .object({
          name: z.string().min(1),
          mountPath: z.string().min(1),
          sizeGB: z.number().int().positive(),
        })
        .optional(),
    }),
  }),
  toRequest: (body) => ({ path: 'services', headers: acceptJson, method: 'POST', body }),
  parse: ({ body }) =>
    z.object({ service: renderServiceSchema, deployId: z.string().optional() }).parse(body),
});
