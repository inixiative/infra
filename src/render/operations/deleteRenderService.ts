import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';

export const deleteRenderService = makeApiOperation({
  key: 'services.delete',
  idempotent: true,
  response: 'empty',
  readError: readRenderError,
  input: z.object({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId }) => ({
    path: 'services/:serviceId',
    headers: acceptJson,
    method: 'DELETE',
    params: { serviceId },
  }),
  parse: () => undefined,
});
