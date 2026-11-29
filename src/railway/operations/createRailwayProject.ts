import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayProjectSummarySchema } from '../railwayProjectSummarySchema.ts';

export const createRailwayProject = makeApiOperation({
  key: 'projects.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    workspaceId: z.string().min(1),
    name: z.string().min(1),
    defaultEnvironmentName: z.string().min(1).optional(),
  }),
  toRequest: ({ workspaceId, name, defaultEnvironmentName = 'production' }) => ({
    query:
      'mutation($input: ProjectCreateInput!) { projectCreate(input: $input) { id name environments { edges { node { id name } } } } }',
    variables: { input: { name, workspaceId, defaultEnvironmentName } },
  }),
  parse: ({ body }) =>
    z.object({ projectCreate: railwayProjectSummarySchema }).parse(body).projectCreate,
});
