import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { resendDomainSchema } from '../resendDomainSchema.ts';

export const fetchResendDomains = makeApiOperation({
  key: 'domains.list',
  idempotent: true,
  response: 'json',
  meta: { name: 'List Resend domains', resourceKind: 'domain' },
  input: z.object({}),
  toRequest: () => ({ path: 'domains' }),
  parse: ({ body }) => z.object({ data: z.array(resendDomainSchema) }).parse(body).data,
});
