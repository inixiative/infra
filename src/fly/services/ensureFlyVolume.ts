import { type ApiClient, ApiError } from '@inixiative/api-client';
import type { ApiOperationOptions } from '@inixiative/api-client/operation';
import { createFlyVolume } from '../operations/createFlyVolume.ts';
import { fetchFlyVolumes } from '../operations/fetchFlyVolumes.ts';

export const ensureFlyVolume = async (
  client: ApiClient,
  input: Parameters<typeof createFlyVolume>[1],
  options?: ApiOperationOptions,
) => {
  const volumes = await fetchFlyVolumes(client, { appName: input.appName }, options);
  const matches = volumes.filter((v) => v.name === input.name);
  if (matches.length > 1) throw new ApiError('conflict', 409, null, 'Multiple matching volumes');
  const volume = matches[0] ?? (await createFlyVolume(client, input, options));
  if (
    volume.name !== input.name ||
    volume.region !== input.region ||
    !volume.encrypted ||
    volume.size_gb < input.sizeGb
  )
    throw new ApiError('conflict', 409, null, 'Volume does not match the requested storage');
  if (volume.state !== 'created' || volume.attached_machine_id)
    throw new ApiError('provider_temporarily_unavailable', 503, null, 'Volume unavailable');
  return volume;
};
