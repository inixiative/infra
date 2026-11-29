import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { readResendError } from '../readResendError.ts';

export const verifyResendDomain = makeApiOperation({
  key: 'domains.verify',
  idempotent: true,
  response: 'empty',
  readError: readResendError,
  meta: { name: 'Ask Resend to check a domain’s DNS records', resourceKind: 'domain' },
  input: z.object({ domainId: z.string().min(1) }),
  toRequest: (params) => ({ path: 'domains/:domainId/verify', method: 'POST', params }),
  parse: () => undefined,
});
