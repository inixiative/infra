import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { infisicalProjectSlug } from '../infisicalProjectSlug.ts';
import { createInfisicalProject } from '../operations/createInfisicalProject.ts';
import { fetchInfisicalProjects } from '../operations/fetchInfisicalProjects.ts';

export const ensureInfisicalProject = async (
  client: ApiClient,
  input: { name: string },
  options?: ApiOperationOptions,
) => {
  const existing = (await fetchInfisicalProjects(client, {}, options)).find(
    (project) => project.name === input.name,
  );
  if (existing) return existing;
  return createInfisicalProject(
    client,
    { projectName: input.name, slug: infisicalProjectSlug(input.name) },
    options,
  );
};
