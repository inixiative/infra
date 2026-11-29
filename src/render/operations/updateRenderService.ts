import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderServiceSchema } from '../renderServiceSchema.ts';

export const updateRenderService = makeApiOperation({
  key: 'services.update',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: z.object({
    serviceId: z.string().min(1),
    image: z.object({ ownerId: z.string().min(1), imagePath: z.string().min(1) }).optional(),
  }),
  toRequest: ({ serviceId, ...body }) => ({
    path: 'services/:serviceId',
    headers: acceptJson,
    method: 'PATCH',
    params: { serviceId },
    body,
  }),
  parse: ({ body }) => renderServiceSchema.parse(body),
});
