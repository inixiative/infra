import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createInfisicalRailwayConnection } from '../operations/createInfisicalRailwayConnection.ts';
import { fetchInfisicalRailwayConnections } from '../operations/fetchInfisicalRailwayConnections.ts';

export const ensureInfisicalRailwayConnection = async (
  client: ApiClient,
  input: Parameters<typeof createInfisicalRailwayConnection>[1],
  options?: ApiOperationOptions,
) => {
  const connections = await fetchInfisicalRailwayConnections(
    client,
    { projectId: input.projectId },
    options,
  );
  const existing = connections.find((connection) => connection.name === input.name);
  if (existing) return existing;
  return createInfisicalRailwayConnection(client, input, options);
};
