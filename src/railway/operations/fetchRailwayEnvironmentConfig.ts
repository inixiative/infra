import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayEntity } from '../railwayEntity.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const fetchRailwayEnvironmentConfig = makeApiOperation({
  key: 'environments.readConfig',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ environmentId: z.string().min(1) }),
  toRequest: ({ environmentId }) => ({
    query:
      'query($id: String!) { environment(id: $id) { unmergedChangesCount config(decryptVariables: false) } }',
    variables: { id: environmentId },
  }),
  parse: ({ body }) => {
    const environment = railwayEntity(
      z
        .object({
          environment: z
            .object({
              unmergedChangesCount: z.number().int().nullish(),
              config: z.record(z.string(), z.unknown()),
            })
            .nullable(),
        })
        .parse(body).environment,
    );
    return {
      unmergedChangesCount: environment.unmergedChangesCount ?? 0,
      config: environment.config,
    };
  },
});
