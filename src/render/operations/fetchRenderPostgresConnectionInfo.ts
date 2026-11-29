import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';

export const fetchRenderPostgresConnectionInfo = makeApiOperation({
  key: 'postgres.readConnectionInfo',
  idempotent: true,
  response: 'json',
  input: z.object({ postgresId: z.string().min(1) }),
  toRequest: ({ postgresId }) => ({
    path: 'postgres/:postgresId/connection-info',
    params: { postgresId },
  }),
  parse: ({ body }) => z.object({ internalConnectionString: z.string().min(1) }).parse(body),
});
