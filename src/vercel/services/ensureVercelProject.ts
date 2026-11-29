import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createVercelProject } from '../operations/createVercelProject.ts';
import { fetchVercelProject } from '../operations/fetchVercelProject.ts';

export const ensureVercelProject = async (
  client: ApiClient,
  input: Parameters<typeof createVercelProject>[1],
  options?: ApiOperationOptions,
) =>
  (await fetchVercelProject(client, { idOrName: input.name, teamId: input.teamId }, options)) ??
  createVercelProject(client, input, options);
