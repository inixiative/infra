import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { deployRailwayServiceInstance } from '../operations/deployRailwayServiceInstance.ts';
import { fetchRailwayServiceInstance } from '../operations/fetchRailwayServiceInstance.ts';

export const deployRailwayServiceOnce = async (
  client: ApiClient,
  input: { readonly serviceId: string; readonly environmentId: string },
  options?: ApiOperationOptions,
) => {
  const instance = await fetchRailwayServiceInstance(client, input, options);
  if (!instance.latestDeployment) await deployRailwayServiceInstance(client, input, options);
  return instance;
};
