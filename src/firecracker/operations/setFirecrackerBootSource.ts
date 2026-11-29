import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const setFirecrackerBootSource = makeApiOperation({
  key: 'bootSource.set',
  idempotent: true,
  response: 'empty',
  input: z.object({ kernel_image_path: z.string().min(1), boot_args: z.string().optional() }),
  toRequest: (body) => ({ path: 'boot-source', method: 'PUT', body }),
  parse: () => undefined,
});
