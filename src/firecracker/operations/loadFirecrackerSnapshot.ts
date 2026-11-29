import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';

export const loadFirecrackerSnapshot = makeApiOperation({
  key: 'snapshots.load',
  idempotent: false,
  response: 'empty',
  input: z.object({
    snapshot_path: z.string().min(1),
    mem_backend: z.object({
      backend_path: z.string().min(1),
      backend_type: z.enum(['File', 'Uffd']),
    }),
    track_dirty_pages: z.boolean().optional(),
    resume_vm: z.boolean().optional(),
  }),
  toRequest: (body) => ({ path: 'snapshot/load', headers: acceptJson, method: 'PUT', body }),
  parse: () => undefined,
});
