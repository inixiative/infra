import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readResendError } from '../readResendError.ts';
import { resendDomainSchema } from '../resendDomainSchema.ts';

export const createResendDomain = makeApiOperation({
  key: 'domains.create',
  idempotent: false,
  response: 'json',
  readError: readResendError,
  meta: { name: 'Register a Resend sending domain', resourceKind: 'domain' },
  input: z.object({
    name: z.string().min(1),
    region: z.enum(['us-east-1', 'eu-west-1', 'sa-east-1', 'ap-northeast-1']).optional(),
  }),
  toRequest: (domain) => ({ path: 'domains', method: 'POST', body: domain }),
  parse: ({ body }) => resendDomainSchema.parse(body),
});
