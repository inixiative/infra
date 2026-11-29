import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { fetchAllRailwayNodes } from '../fetchAllRailwayNodes.ts';
import { createRailwayService } from '../operations/createRailwayService.ts';
import { fetchRailwayServicesPage } from '../operations/fetchRailwayServicesPage.ts';

export const ensureRailwayService = async (
  client: ApiClient,
  input: { readonly projectId: string; readonly environmentId: string; readonly name: string },
  options?: ApiOperationOptions,
): Promise<string> => {
  const services = await fetchAllRailwayNodes((page) =>
    fetchRailwayServicesPage(client, { ...page, projectId: input.projectId }, options),
  );
  const existing = services.find((service) => service.name === input.name);
  if (existing) return existing.id;
  return (
    await createRailwayService(client, input, { timeoutMs: slowRequestTimeoutMs, ...options })
  ).id;
};
