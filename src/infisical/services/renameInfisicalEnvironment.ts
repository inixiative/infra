import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { fetchInfisicalProject } from '../operations/fetchInfisicalProject.ts';
import { updateInfisicalEnvironment } from '../operations/updateInfisicalEnvironment.ts';

export const renameInfisicalEnvironment = async (
  client: ApiClient,
  input: { projectId: string; fromSlug: string; name: string; slug: string },
  options?: ApiOperationOptions,
) => {
  const { environments } = await fetchInfisicalProject(
    client,
    { projectId: input.projectId },
    options,
  );
  const renamed = environments.find((environment) => environment.slug === input.slug);
  if (renamed) return renamed;
  const current = environments.find((environment) => environment.slug === input.fromSlug);
  if (!current) return null;
  return updateInfisicalEnvironment(
    client,
    { projectId: input.projectId, environmentId: current.id, name: input.name, slug: input.slug },
    options,
  );
};
