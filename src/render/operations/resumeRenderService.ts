import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const resumeRenderService = makeApiOperation({
  key: 'services.resume',
  idempotent: true,
  response: 'empty',
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    path: 'services/:serviceId/resume',
    method: 'POST',
    params: { serviceId },
  }),
  parse: () => undefined,
});
