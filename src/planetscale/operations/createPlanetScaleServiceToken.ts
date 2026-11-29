import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleServiceTokenSchema } from '../planetscaleServiceTokenSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const createPlanetScaleServiceToken = makeApiOperation({
  key: 'serviceTokens.create',
  idempotent: false,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Create a PlanetScale service token', resourceKind: 'serviceToken' },
  input: z.object({
    organization: z.string().min(1),
    name: z.string().min(1).optional(),
    ttl: z.number().int().positive().optional(),
  }),
  toRequest: ({ organization, ...serviceToken }) => ({
    path: 'organizations/:organization/service-tokens',
    method: 'POST',
    params: { organization },
    body: serviceToken,
  }),
  parse: ({ body }) => planetscaleServiceTokenSchema.parse(body),
});
