import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalProjectSchema } from '../infisicalProjectSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalProjects = makeApiOperation({
  key: 'projects.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'List Infisical projects', resourceKind: 'project' },
  input: z.object({
    type: z.enum(['secret-manager', 'cert-manager', 'kms', 'secret-scanning']).optional(),
  }),
  toRequest: ({ type = 'secret-manager' }) => ({ path: 'v1/projects', query: { type } }),
  parse: ({ body }) => z.object({ projects: z.array(infisicalProjectSchema) }).parse(body).projects,
});
