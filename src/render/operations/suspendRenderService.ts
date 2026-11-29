import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';

export const suspendRenderService = makeApiOperation({
  key: 'services.suspend',
  idempotent: true,
  response: 'empty',
  readError: readRenderError,
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    path: 'services/:serviceId/suspend',
    headers: acceptJson,
    method: 'POST',
    params: { serviceId },
  }),
  parse: () => undefined,
});
