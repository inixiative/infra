import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { HostingWorkspace } from '../../core/contracts.ts';
import { fetchAllRenderItems } from '../fetchAllRenderItems.ts';
import { fetchRenderOwnersPage } from '../operations/fetchRenderOwnersPage.ts';

export const fetchRenderWorkspaces = async (
  client: ApiClient,
  options?: ApiOperationOptions,
): Promise<HostingWorkspace[]> => {
  const owners = await fetchAllRenderItems((page) => fetchRenderOwnersPage(client, page, options));
  return owners.map((owner) => ({ id: owner.id, name: owner.name || owner.email || owner.id }));
};
