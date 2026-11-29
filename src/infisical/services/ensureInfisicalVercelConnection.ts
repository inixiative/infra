import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createInfisicalVercelConnection } from '../operations/createInfisicalVercelConnection.ts';
import { fetchInfisicalVercelConnections } from '../operations/fetchInfisicalVercelConnections.ts';

export const ensureInfisicalVercelConnection = async (
  client: ApiClient,
  input: Parameters<typeof createInfisicalVercelConnection>[1],
  options?: ApiOperationOptions,
) => {
  const connections = await fetchInfisicalVercelConnections(
    client,
    { projectId: input.projectId },
    options,
  );
  const existing = connections.find((connection) => connection.name === input.name);
  if (existing) return existing;
  return createInfisicalVercelConnection(client, input, options);
};
