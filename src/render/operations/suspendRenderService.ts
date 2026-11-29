import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const suspendRenderService = makeApiOperation({
  key: 'services.suspend',
  idempotent: true,
  response: 'empty',
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    path: 'services/:serviceId/suspend',
    method: 'POST',
    params: { serviceId },
  }),
  parse: () => undefined,
});
