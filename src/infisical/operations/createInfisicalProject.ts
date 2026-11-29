import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalProjectSchema } from '../infisicalProjectSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const createInfisicalProject = makeApiOperation({
  key: 'projects.create',
  idempotent: false,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Create an Infisical project', resourceKind: 'project' },
  input: z.object({
    projectName: z.string().min(1).max(64),
    slug: z.string().min(5).max(64).optional(),
    projectDescription: z.string().max(1024).optional(),
  }),
  toRequest: (project) => ({ path: 'v1/projects', method: 'POST', body: project }),
  parse: ({ body }) => z.object({ project: infisicalProjectSchema }).parse(body).project,
});
