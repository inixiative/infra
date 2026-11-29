import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderPostgresSchema } from '../renderPostgresSchema.ts';

export const fetchRenderPostgres = makeApiOperation({
  key: 'postgres.read',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: z.object({ postgresId: z.string().min(1) }),
  toRequest: ({ postgresId }) => ({
    path: 'postgres/:postgresId',
    headers: acceptJson,
    params: { postgresId },
  }),
  parse: ({ body }) => renderPostgresSchema.parse(body),
});
