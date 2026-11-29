import type { ApiOperationOptions } from '@inixiative/api-client/operation';

export type PlanetScaleReadyWaitOptions = ApiOperationOptions & {
  intervalMs?: number;
  waitMs?: number;
};
