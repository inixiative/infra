import { ApiError } from '@inixiative/api-client';
import type { ArchiveDeployment } from './contracts.ts';

export const archiveTokenOrThrow = (deployment: ArchiveDeployment): string => {
  if (!deployment.archiveToken) throw new ApiError('invalid_request', 400);
  return deployment.archiveToken;
};
