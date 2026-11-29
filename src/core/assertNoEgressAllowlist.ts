import { ApiError } from '@inixiative/api-client';

export const assertNoEgressAllowlist = (egressAllowlist: readonly string[] | undefined): void => {
  if (egressAllowlist && egressAllowlist.length > 0) throw new ApiError('invalid_request', 400);
};
