import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';

export const upsertRailwayServiceVariables = makeApiOperation({
  key: 'variables.upsert',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    serviceId: z.string().min(1),
    variables: z.record(z.string(), z.string()),
    skipDeploys: z.boolean().optional(),
  }),
  toRequest: ({ skipDeploys = true, ...input }) => ({
    query:
      'mutation($input: VariableCollectionUpsertInput!) { variableCollectionUpsert(input: $input) }',
    variables: { input: { ...input, skipDeploys } },
  }),
  parse: () => undefined,
});
