import type {
  InfrastructureResourceClass,
  InfrastructureResourceLifecyclePolicy,
  WarmRetentionMode,
  WorkingHoursSchedule,
} from './lifecycleTypes.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export type InfrastructureResourceLifecyclePolicyOptions = {
  readonly warmRetentionMode?: WarmRetentionMode;
  readonly workingHoursPrewarm?: WorkingHoursSchedule;
};

export const defaultInfrastructureResourceLifecyclePolicy = (
  infrastructureResourceClass: InfrastructureResourceClass,
  options: InfrastructureResourceLifecyclePolicyOptions = {},
): InfrastructureResourceLifecyclePolicy => {
  switch (infrastructureResourceClass) {
    case 'warm-interactive':
      return {
        infrastructureResourceClass,
        idleSuspendMs: 8 * MINUTE_MS,
        idleStopMs: 3 * HOUR_MS,
        drainGraceMs: 60_000,
        pendingApprovalGraceMs: 0,
        maxLifetimeMs: 24 * HOUR_MS,
        maxSuspendedMs: 14 * DAY_MS,
        softMemoryRecycleMb: 1536,
        hardMemoryCapMb: 2048,
        requireArchiveFlushBeforeWindDown: false,
        workingHoursPrewarm: options.workingHoursPrewarm,
        idleAction: 'suspend',
      };
    case 'warm-pool':
      return {
        infrastructureResourceClass,
        idleSuspendMs: options.warmRetentionMode === 'extended' ? 60 * MINUTE_MS : 5 * MINUTE_MS,
        idleStopMs: 3 * HOUR_MS,
        drainGraceMs: 60_000,
        pendingApprovalGraceMs: 0,
        maxLifetimeMs: 24 * HOUR_MS,
        maxSuspendedMs: 7 * DAY_MS,
        softMemoryRecycleMb: 1536,
        hardMemoryCapMb: 2048,
        requireArchiveFlushBeforeWindDown: false,
        workingHoursPrewarm: options.workingHoursPrewarm,
        idleAction: 'suspend',
      };
    case 'batch-worker':
      return {
        infrastructureResourceClass,
        idleSuspendMs: 5 * MINUTE_MS,
        idleStopMs: 5 * MINUTE_MS,
        drainGraceMs: 120_000,
        pendingApprovalGraceMs: 0,
        maxLifetimeMs: 4 * HOUR_MS,
        maxSuspendedMs: 24 * HOUR_MS,
        softMemoryRecycleMb: 1536,
        hardMemoryCapMb: 2048,
        requireArchiveFlushBeforeWindDown: false,
        idleAction: 'terminate',
      };
    case 'ephemeral-session':
      return {
        infrastructureResourceClass,
        idleSuspendMs: 15 * MINUTE_MS,
        idleStopMs: 15 * MINUTE_MS,
        drainGraceMs: 60_000,
        pendingApprovalGraceMs: 30 * MINUTE_MS,
        maxLifetimeMs: 24 * HOUR_MS,
        maxSuspendedMs: 7 * DAY_MS,
        softMemoryRecycleMb: null,
        hardMemoryCapMb: null,
        requireArchiveFlushBeforeWindDown: true,
        idleAction: 'suspend',
      };
    case 'always-on':
      return {
        infrastructureResourceClass,
        idleSuspendMs: null,
        idleStopMs: null,
        drainGraceMs: 60_000,
        pendingApprovalGraceMs: 0,
        maxLifetimeMs: null,
        maxSuspendedMs: null,
        softMemoryRecycleMb: null,
        hardMemoryCapMb: null,
        requireArchiveFlushBeforeWindDown: false,
        idleAction: 'keep_warm',
      };
  }
};
