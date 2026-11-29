import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const deleteRenderService = makeApiOperation({
  key: 'services.delete',
  idempotent: true,
  response: 'empty',
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    path: 'services/:serviceId',
    method: 'DELETE',
    params: { serviceId },
  }),
  parse: () => undefined,
});
