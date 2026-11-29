import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readResendError } from '../readResendError.ts';
import { resendDomainSchema } from '../resendDomainSchema.ts';

export const fetchResendDomains = makeApiOperation({
  key: 'domains.list',
  idempotent: true,
  response: 'json',
  readError: readResendError,
  meta: { name: 'List Resend domains', resourceKind: 'domain' },
  input: z.object({}),
  toRequest: () => ({ path: 'domains' }),
  parse: ({ body }) => z.object({ data: z.array(resendDomainSchema) }).parse(body).data,
});
