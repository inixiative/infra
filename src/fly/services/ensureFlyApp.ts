import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import type { FlyApp } from '../flyContracts.ts';
import { createFlyApp } from '../operations/createFlyApp.ts';
import { fetchFlyApp } from '../operations/fetchFlyApp.ts';

const assertFlyAppMatches = (
  app: FlyApp,
  expected: { readonly orgSlug: string; readonly network?: string },
): FlyApp => {
  const mismatches = [
    app.organization && app.organization.slug !== expected.orgSlug && 'orgSlug',
    expected.network !== undefined &&
      app.network !== undefined &&
      app.network !== expected.network &&
      'network',
  ].filter((mismatch) => mismatch !== false);
  if (mismatches.length > 0) throw new ApiError('conflict', 409, null, mismatches.join(', '));
  return app;
};

export const ensureFlyApp = async (
  client: ApiClient,
  input: {
    readonly appName: string;
    readonly orgSlug: string;
    readonly network?: string;
    readonly enableSubdomains?: boolean;
  },
  options?: ApiOperationOptions,
): Promise<FlyApp> => {
  const existing = await fetchFlyApp(client, { appName: input.appName }, options);
  if (existing) return assertFlyAppMatches(existing, input);
  try {
    await createFlyApp(client, input, options);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.providerStatus === 409 || error.providerStatus === 422)
    ) {
      const raced = await fetchFlyApp(client, { appName: input.appName }, options);
      if (raced) return assertFlyAppMatches(raced, input);
    }
    throw error;
  }
  const created = await fetchFlyApp(client, { appName: input.appName }, options);
  if (!created)
    throw new ApiError(
      'provider_failed',
      502,
      null,
      `Fly app ${input.appName} missing after create`,
    );
  return assertFlyAppMatches(created, input);
};
