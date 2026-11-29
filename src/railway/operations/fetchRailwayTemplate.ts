import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { railwayGraphqlErrorCode } from '../railwayGraphqlErrorCode.ts';
import { railwayTemplateSchema } from '../railwayTemplateSchema.ts';

export const fetchRailwayTemplate = makeApiOperation({
  key: 'templates.read',
  idempotent: true,
  response: 'graphql',
  errorCode: railwayGraphqlErrorCode,
  input: z.object({ code: z.string().min(1) }),
  toRequest: (variables) => ({
    query: 'query($code: String!) { template(code: $code) { id name serializedConfig } }',
    variables,
  }),
  parse: ({ body }) => z.object({ template: railwayTemplateSchema }).parse(body).template,
});
