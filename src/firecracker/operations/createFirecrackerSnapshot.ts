import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const createFirecrackerSnapshot = makeApiOperation({
  key: 'snapshots.create',
  idempotent: false,
  response: 'empty',
  input: z.object({
    snapshot_type: z.enum(['Full', 'Diff']),
    snapshot_path: z.string().min(1),
    mem_file_path: z.string().min(1),
  }),
  toRequest: (body) => ({ path: 'snapshot/create', method: 'PUT', body }),
  parse: () => undefined,
});
