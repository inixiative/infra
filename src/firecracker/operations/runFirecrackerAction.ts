import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';

export const runFirecrackerAction = makeApiOperation({
  key: 'actions.run',
  idempotent: false,
  response: 'empty',
  input: z.object({ action_type: z.enum(['InstanceStart', 'SendCtrlAltDel', 'FlushMetrics']) }),
  toRequest: (body) => ({ path: 'actions', headers: acceptJson, method: 'PUT', body }),
  parse: () => undefined,
});
