import { RENDER_FAILED_DEPLOY_STATUSES } from './renderFailedDeployStatuses.ts';

export const RENDER_ENDED_DEPLOY_STATUSES: ReadonlySet<string> = new Set([
  ...RENDER_FAILED_DEPLOY_STATUSES,
  'deactivated',
]);
