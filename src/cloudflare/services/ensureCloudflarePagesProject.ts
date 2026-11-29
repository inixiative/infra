import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createCloudflarePagesProject } from '../operations/createCloudflarePagesProject.ts';
import { fetchCloudflarePagesProject } from '../operations/fetchCloudflarePagesProject.ts';

export const ensureCloudflarePagesProject = async (
  client: ApiClient,
  input: Parameters<typeof createCloudflarePagesProject>[1],
  options?: ApiOperationOptions,
) =>
  (await fetchCloudflarePagesProject(
    client,
    { accountId: input.accountId, projectName: input.projectName },
    options,
  )) ?? createCloudflarePagesProject(client, input, options);
