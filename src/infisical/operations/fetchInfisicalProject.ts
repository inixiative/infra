import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalProjectSchema } from '../infisicalProjectSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

export const fetchInfisicalProject = makeApiOperation({
  key: 'projects.read',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Read an Infisical project with its environments', resourceKind: 'project' },
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: (params) => ({ path: 'v1/projects/:projectId', params }),
  parse: ({ body }) => z.object({ project: infisicalProjectSchema }).parse(body).project,
});
