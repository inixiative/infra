import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';

export const fetchRenderPostgresConnectionInfo = makeApiOperation({
  key: 'postgres.readConnectionInfo',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: z.object({ postgresId: z.string().min(1) }),
  toRequest: ({ postgresId }) => ({
    path: 'postgres/:postgresId/connection-info',
    headers: acceptJson,
    params: { postgresId },
  }),
  parse: ({ body }) => z.object({ internalConnectionString: z.string().min(1) }).parse(body),
});
