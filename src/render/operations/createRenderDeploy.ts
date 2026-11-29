import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const createRenderDeploy = makeApiOperation({
  key: 'deploys.create',
  idempotent: false,
  response: 'json',
  input: z.object({ serviceId: z.string().min(1), imageUrl: z.string().min(1).optional() }),
  toRequest: ({ serviceId, imageUrl }) => ({
    path: 'services/:serviceId/deploys',
    method: 'POST',
    params: { serviceId },
    body: { imageUrl },
  }),
  parse: ({ body }) => z.object({ id: z.string().min(1) }).parse(body),
});
