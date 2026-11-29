import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderPostgresSchema } from '../renderPostgresSchema.ts';

export const createRenderPostgres = makeApiOperation({
  key: 'postgres.create',
  idempotent: false,
  response: 'json',
  readError: readRenderError,
  input: z.object({
    name: z.string().min(1),
    ownerId: z.string().min(1),
    plan: z.string().min(1),
    version: z.string().min(1),
    region: z.string().min(1),
    databaseName: z.string().min(1),
    databaseUser: z.string().min(1),
  }),
  toRequest: (body) => ({ path: 'postgres', headers: acceptJson, method: 'POST', body }),
  parse: ({ body }) => renderPostgresSchema.parse(body),
});
