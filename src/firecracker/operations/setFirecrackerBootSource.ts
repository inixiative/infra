import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';

export const setFirecrackerBootSource = makeApiOperation({
  key: 'bootSource.set',
  idempotent: true,
  response: 'empty',
  input: z.object({ kernel_image_path: z.string().min(1), boot_args: z.string().optional() }),
  toRequest: (body) => ({ path: 'boot-source', headers: acceptJson, method: 'PUT', body }),
  parse: () => undefined,
});
