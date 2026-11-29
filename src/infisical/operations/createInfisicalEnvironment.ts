import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalEnvironmentSchema } from '../infisicalEnvironmentSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const createInfisicalEnvironment = makeApiOperation({
  key: 'environments.create',
  idempotent: false,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Create an Infisical environment', resourceKind: 'environment' },
  input: z.object({
    projectId: z.string().min(1),
    name: z.string().min(1).max(255),
    slug: z.string().min(1).max(64),
    position: z.number().optional(),
  }),
  toRequest: ({ projectId, ...environment }) => ({
    path: 'v1/projects/:projectId/environments',
    method: 'POST',
    params: { projectId },
    body: environment,
  }),
  parse: ({ body }) =>
    z.object({ environment: infisicalEnvironmentSchema }).parse(body).environment,
});
