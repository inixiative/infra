import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';
import { railwayPage } from '../railwayPage.ts';
import { railwayPageInputSchema } from '../railwayPageInputSchema.ts';

export const fetchRailwayVolumeInstancesPage = makeApiOperation({
  key: 'volumeInstances.list',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: railwayPageInputSchema.extend({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
  }),
  toRequest: ({ projectId, environmentId, after, first = 100 }) => ({
    query:
      'query($id: String!, $projectId: String, $first: Int, $after: String) { environment(id: $id, projectId: $projectId) { volumeInstances(first: $first, after: $after) { edges { node { serviceId mountPath deletedAt volume { id name } } } pageInfo { hasNextPage endCursor } } } }',
    variables: { id: environmentId, projectId, first, after },
  }),
  parse: ({ body }) =>
    railwayPage(
      z.object({ environment: z.unknown() }).parse(body).environment,
      'volumeInstances',
      z.object({
        serviceId: z.string().nullable(),
        mountPath: z.string(),
        deletedAt: z.string().nullable(),
        volume: railwayNamedResourceSchema,
      }),
    ),
});
