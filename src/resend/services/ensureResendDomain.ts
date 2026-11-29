import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createResendDomain } from '../operations/createResendDomain.ts';
import { fetchResendDomain } from '../operations/fetchResendDomain.ts';
import { fetchResendDomains } from '../operations/fetchResendDomains.ts';

export const ensureResendDomain = async (
  client: ApiClient,
  input: Parameters<typeof createResendDomain>[1],
  options?: ApiOperationOptions,
) => {
  const existing = (await fetchResendDomains(client, {}, options)).find(
    (domain) => domain.name === input.name,
  );
  if (!existing) return createResendDomain(client, input, options);
  return fetchResendDomain(client, { domainId: existing.id }, options);
};
