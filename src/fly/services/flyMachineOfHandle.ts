import { ApiError } from '@inixiative/api-client';
import type { InfrastructureResourceHandle } from '../../core/contracts.ts';

export const flyMachineOfHandle = ({ appName, externalId }: InfrastructureResourceHandle) => {
  if (!appName) throw new ApiError('invalid_request', 400);
  return { appName, machineId: externalId };
};
