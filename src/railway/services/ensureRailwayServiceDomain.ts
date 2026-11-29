import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createRailwayServiceDomain } from '../operations/createRailwayServiceDomain.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';

export const ensureRailwayServiceDomain = async (
  client: ApiClient,
  input: {
    readonly serviceId: string;
    readonly environmentId: string;
    readonly targetPort?: number;
  },
  options?: ApiOperationOptions,
): Promise<string> => {
  const { serviceId, environmentId } = input;
  const instance = await fetchRailwayServiceInstance(client, { serviceId, environmentId }, options);
  const [existing] = instance.domains;
  if (existing) return existing;
  return (await createRailwayServiceDomain(client, input, options)).domain;
};
