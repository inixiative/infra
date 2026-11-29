import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { resendDomainSchema } from '../resendDomainSchema.ts';

export const fetchResendDomain = makeApiOperation({
  key: 'domains.read',
  idempotent: true,
  response: 'json',
  meta: { name: 'Read a Resend domain with its DNS records', resourceKind: 'domain' },
  input: z.object({ domainId: z.string().min(1) }),
  toRequest: (params) => ({ path: 'domains/:domainId', params }),
  parse: ({ body }) => resendDomainSchema.parse(body),
});
