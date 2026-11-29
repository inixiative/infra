import type { ApiClient } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createInfisicalSecretImport } from '../operations/createInfisicalSecretImport.ts';
import { fetchInfisicalSecretImports } from '../operations/fetchInfisicalSecretImports.ts';

export const ensureInfisicalSecretImport = async (
  client: ApiClient,
  input: Parameters<typeof createInfisicalSecretImport>[1],
  options?: ApiOperationOptions,
) => {
  const { projectId, environment, path } = input;
  const imports = await fetchInfisicalSecretImports(
    client,
    { projectId, environment, path },
    options,
  );
  const existing = imports.find(
    (secretImport) =>
      secretImport.importEnv.slug === input.sourceEnvironment &&
      secretImport.importPath === input.sourcePath,
  );
  if (existing) return existing;
  return createInfisicalSecretImport(client, input, options);
};
