import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const scheduleRailwayProjectDelete = makeApiOperation({
  key: 'projects.scheduleDelete',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ projectId: z.string().min(1) }),
  toRequest: ({ projectId }) => ({
    query: 'mutation($id: String!) { projectScheduleDelete(id: $id) }',
    variables: { id: projectId },
  }),
  parse: () => undefined,
});
