import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';

export const setFirecrackerMachineConfig = makeApiOperation({
  key: 'machineConfig.set',
  idempotent: true,
  response: 'empty',
  input: z.object({
    vcpu_count: z.number().int().positive(),
    mem_size_mib: z.number().int().positive(),
    smt: z.boolean().optional(),
    track_dirty_pages: z.boolean().optional(),
  }),
  toRequest: (body) => ({ path: 'machine-config', headers: acceptJson, method: 'PUT', body }),
  parse: () => undefined,
});
