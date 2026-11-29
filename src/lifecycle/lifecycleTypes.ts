import type { InfraProviderId } from '../core/providers.ts';

export const INFRASTRUCTURE_RESOURCE_LIFECYCLE_STATES = [
  'provisioning',
  'booting',
  'warm',
  'active',
  'draining',
  'suspending',
  'suspended',
  'terminating',
  'destroyed',
  'failed',
  'orphaned',
] as const;

export type InfrastructureResourceLifecycleState =
  (typeof INFRASTRUCTURE_RESOURCE_LIFECYCLE_STATES)[number];

export const INFRASTRUCTURE_RESOURCE_CLASSES = [
  'warm-interactive',
  'warm-pool',
  'batch-worker',
  'ephemeral-session',
  'always-on',
] as const;

export type InfrastructureResourceClass = (typeof INFRASTRUCTURE_RESOURCE_CLASSES)[number];

export type WarmRetentionMode = 'short' | 'extended';

export type WorkingHoursSchedule = {
  readonly timezoneOffsetMinutes: number;
  readonly startHour: number;
  readonly endHour: number;
  readonly weekdaysOnly: boolean;
  readonly prewarmLeadMs: number;
};

export type InfrastructureResourceIdleAction = 'suspend' | 'terminate' | 'keep_warm';

export type InfrastructureResourceLifecyclePolicy = {
  readonly infrastructureResourceClass: InfrastructureResourceClass;
  readonly idleSuspendMs: number | null;
  readonly idleStopMs: number | null;
  readonly drainGraceMs: number;
  readonly pendingApprovalGraceMs: number;
  readonly maxLifetimeMs: number | null;
  readonly maxSuspendedMs: number | null;
  readonly softMemoryRecycleMb: number | null;
  readonly hardMemoryCapMb: number | null;
  readonly requireArchiveFlushBeforeWindDown: boolean;
  readonly workingHoursPrewarm?: WorkingHoursSchedule;
  readonly idleAction: InfrastructureResourceIdleAction;
};

export type InfrastructureResourceLifecycleSnapshot = {
  readonly infrastructureResourceClass: InfrastructureResourceClass;
  readonly provider: InfraProviderId;
  readonly state: InfrastructureResourceLifecycleState;
  readonly createdAtMs: number;
  readonly lastActivityAtMs: number;
  readonly stateEnteredAtMs: number;
  readonly inFlightTurns: number;
  readonly activeBackgroundShells: number;
  readonly pendingApprovals?: number;
  readonly archiveFlushed: boolean;
  readonly provisionedMemoryMb?: number;
  readonly rssMemoryMb?: number;
  readonly pinnedWarm?: boolean;
  readonly warmRetentionMode?: WarmRetentionMode;
};

export type InfrastructureResourceLifecycleAction =
  | 'none'
  | 'prewarm'
  | 'drain'
  | 'suspend'
  | 'terminate'
  | 'recycle';

export type InfrastructureResourceLifecycleDecision = {
  readonly action: InfrastructureResourceLifecycleAction;
  readonly reason: string;
  readonly nextCheckAtMs: number | null;
};
