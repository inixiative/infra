import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayTemplateConfigSchema } from '../railwayTemplateConfigSchema.ts';

export const deployRailwayTemplate = makeApiOperation({
  key: 'templates.deploy',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({
    projectId: z.string().min(1),
    environmentId: z.string().min(1),
    templateId: z.string().min(1),
    serializedConfig: railwayTemplateConfigSchema,
  }),
  toRequest: (input) => ({
    query:
      'mutation($input: TemplateDeployV2Input!) { templateDeployV2(input: $input) { projectId workflowId } }',
    variables: { input },
  }),
  parse: ({ body }) =>
    z
      .object({
        templateDeployV2: z.object({
          projectId: z.string().min(1),
          workflowId: z.string().min(1).nullish(),
        }),
      })
      .parse(body).templateDeployV2,
});
