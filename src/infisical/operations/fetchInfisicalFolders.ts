import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalFolderSchema } from '../infisicalFolderSchema.ts';

export const fetchInfisicalFolders = makeApiOperation({
  key: 'folders.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List the folders under an Infisical path', resourceKind: 'folder' },
  input: z.object({
    projectId: z.string().min(1),
    environment: z.string().min(1),
    path: z.string().min(1),
  }),
  toRequest: ({ projectId, environment, path }) => ({
    path: 'v1/folders',
    query: { workspaceId: projectId, environment, path },
  }),
  parse: ({ body }) => z.object({ folders: z.array(infisicalFolderSchema) }).parse(body).folders,
});
