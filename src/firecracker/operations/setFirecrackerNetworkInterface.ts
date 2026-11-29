import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { firecrackerIdSchema } from '../firecrackerIdSchema.ts';

export const setFirecrackerNetworkInterface = makeApiOperation({
  key: 'networkInterfaces.set',
  idempotent: true,
  response: 'empty',
  input: z.object({
    iface_id: firecrackerIdSchema,
    host_dev_name: z.string().min(1),
    guest_mac: z.string().min(1).optional(),
  }),
  toRequest: (body) => ({
    path: 'network-interfaces/:ifaceId',
    headers: acceptJson,
    method: 'PUT',
    params: { ifaceId: body.iface_id },
    body,
  }),
  parse: () => undefined,
});
