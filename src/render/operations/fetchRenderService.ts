import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderServiceSchema } from '../renderServiceSchema.ts';

export const fetchRenderService = makeApiOperation({
  key: 'services.read',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    path: 'services/:serviceId',
    headers: acceptJson,
    params: { serviceId },
  }),
  parse: ({ body }) => renderServiceSchema.parse(body),
});
