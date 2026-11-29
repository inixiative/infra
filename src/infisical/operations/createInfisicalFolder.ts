import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalFolderSchema } from '../infisicalFolderSchema.ts';

export const createInfisicalFolder = makeApiOperation({
  key: 'folders.create',
  idempotent: false,
  response: 'json',
  meta: { name: 'Create an Infisical folder', resourceKind: 'folder' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    name: z.string().min(1),
    path: z.string().min(1),
  }),
  toRequest: ({ projectId, ...folder }) => ({
    path: 'v1/folders',
    method: 'POST',
    body: { workspaceId: projectId, ...folder },
  }),
  parse: ({ body }) => z.object({ folder: infisicalFolderSchema }).parse(body).folder,
});
