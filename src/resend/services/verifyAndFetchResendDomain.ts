import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchResendDomain } from '../operations/fetchResendDomain.ts';
import { verifyResendDomain } from '../operations/verifyResendDomain.ts';

export const verifyAndFetchResendDomain = async (
  client: ApiClient,
  input: { domainId: string },
  options?: ApiOperationOptions,
) => {
  await verifyResendDomain(client, input, options);
  return fetchResendDomain(client, input, options);
};
