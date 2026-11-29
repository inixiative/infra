import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayNamedResourceSchema } from '../railwayNamedResourceSchema.ts';

export const renameRailwayVolume = makeApiOperation({
  key: 'volumes.rename',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ volumeId: z.string().min(1), name: z.string().min(1) }),
  toRequest: ({ volumeId, name }) => ({
    query:
      'mutation($volumeId: String!, $input: VolumeUpdateInput!) { volumeUpdate(volumeId: $volumeId, input: $input) { id name } }',
    variables: { volumeId, input: { name } },
  }),
  parse: ({ body }) =>
    z.object({ volumeUpdate: railwayNamedResourceSchema }).parse(body).volumeUpdate,
});
