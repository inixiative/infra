import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { renderServiceSchema } from '../renderServiceSchema.ts';

export const fetchRenderService = makeApiOperation({
  key: 'services.read',
  idempotent: true,
  response: 'json',
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({ path: 'services/:serviceId', params: { serviceId } }),
  parse: ({ body }) => renderServiceSchema.parse(body),
});
