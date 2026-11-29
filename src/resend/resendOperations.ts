import { defineApiOperations } from '@inixiative/api-client/operation';
import { createResendDomain } from './operations/createResendDomain.ts';
import { fetchResendDomain } from './operations/fetchResendDomain.ts';
import { fetchResendDomains } from './operations/fetchResendDomains.ts';
import { verifyResendDomain } from './operations/verifyResendDomain.ts';

export const resendOperations = defineApiOperations({
  'domains.create': createResendDomain,
  'domains.list': fetchResendDomains,
  'domains.read': fetchResendDomain,
  'domains.verify': verifyResendDomain,
});
