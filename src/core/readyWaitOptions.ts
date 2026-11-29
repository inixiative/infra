import type { ApiOperationOptions } from '@inixiative/api-client/operation';

export type ReadyWaitOptions = ApiOperationOptions & {
  intervalMs?: number;
  waitMs?: number;
};
