import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { firecrackerIdSchema } from '../firecrackerIdSchema.ts';

export const setFirecrackerDrive = makeApiOperation({
  key: 'drives.set',
  idempotent: true,
  response: 'empty',
  input: z.object({
    drive_id: firecrackerIdSchema,
    path_on_host: z.string().min(1),
    is_root_device: z.boolean(),
    is_read_only: z.boolean(),
  }),
  toRequest: (body) => ({
    path: 'drives/:driveId',
    headers: acceptJson,
    method: 'PUT',
    params: { driveId: body.drive_id },
    body,
  }),
  parse: () => undefined,
});
