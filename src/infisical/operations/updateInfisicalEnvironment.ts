import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalEnvironmentSchema } from '../infisicalEnvironmentSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const updateInfisicalEnvironment = makeApiOperation({
  key: 'environments.update',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Rename or reorder an Infisical environment', resourceKind: 'environment' },
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    name: z.string().min(1).max(255).optional(),
    slug: z.string().min(1).max(64).optional(),
    position: z.number().optional(),
  }),
  toRequest: ({ projectId, environmentId, ...environment }) => ({
    path: 'v1/projects/:projectId/environments/:environmentId',
    method: 'PATCH',
    params: { projectId, environmentId },
    body: environment,
  }),
  parse: ({ body }) =>
    z.object({ environment: infisicalEnvironmentSchema }).parse(body).environment,
});
