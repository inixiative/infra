import { ApiError } from '@inixiative/api-client';
import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { flyMachineInputSchema } from '../flyMachineInputSchema.ts';
import { readFlyError } from '../readFlyError.ts';

export const waitForFlyMachineState = makeApiOperation({
  key: 'machines.wait',
  idempotent: true,
  response: 'empty',
  readError: readFlyError,
  readableStatuses: [408],
  input: flyMachineInputSchema.extend({
    state: z.enum(['started', 'stopped', 'suspended', 'destroyed']),
    timeoutSeconds: z.number().int().positive().max(60).optional(),
  }),
  toRequest: ({ appName, machineId, state, timeoutSeconds }) => ({
    path: 'apps/:appName/machines/:machineId/wait',
    headers: acceptJson,
    params: { appName, machineId },
    query: { state, ...(timeoutSeconds === undefined ? {} : { timeout: timeoutSeconds }) },
  }),
  parse: ({ status }) => {
    // why: Fly answers 408 when the machine has not reached the state yet; asking again is safe.
    if (status === 408)
      throw new ApiError('provider_temporarily_unavailable', 502, null, null, 408);
  },
});
