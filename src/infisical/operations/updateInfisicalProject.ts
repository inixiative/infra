import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalProjectSchema } from '../infisicalProjectSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const updateInfisicalProject = makeApiOperation({
  key: 'projects.update',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Update an Infisical project', resourceKind: 'project' },
  input: z.object({
    projectId: z.string().min(1),
    name: z.string().min(1).max(64).optional(),
    slug: z.string().min(5).max(64).optional(),
    description: z.string().max(1024).optional(),
  }),
  toRequest: ({ projectId, ...project }) => ({
    path: 'v1/projects/:projectId',
    method: 'PATCH',
    params: { projectId },
    body: project,
  }),
  parse: ({ body }) => z.object({ project: infisicalProjectSchema }).parse(body).project,
});
