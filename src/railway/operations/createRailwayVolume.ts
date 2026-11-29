import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const createRailwayVolume = makeApiOperation({
  key: 'volumes.create',
  idempotent: false,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    serviceId: z.string().min(1),
    mountPath: z.string().min(1),
  }),
  toRequest: (input) => ({
    query: 'mutation($input: VolumeCreateInput!) { volumeCreate(input: $input) { id } }',
    variables: { input },
  }),
  parse: ({ body }) =>
    z.object({ volumeCreate: z.object({ id: z.string().min(1) }) }).parse(body).volumeCreate,
});
