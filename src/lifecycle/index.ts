export {
  HOSTING_PRICING_RATES,
  type HostingCostProjection,
  type HostingCostProjectionInput,
  projectHostingMonthlyCost,
} from './costProjection.ts';
export { evaluateInfrastructureResourceLifecycle } from './evaluateInfrastructureResourceLifecycle.ts';
export {
  defaultInfrastructureResourceLifecyclePolicy,
  type InfrastructureResourceLifecyclePolicyOptions,
} from './lifecyclePolicy.ts';
export {
  INFRASTRUCTURE_RESOURCE_CLASSES,
  INFRASTRUCTURE_RESOURCE_LIFECYCLE_STATES,
  type InfrastructureResourceClass,
  type InfrastructureResourceIdleAction,
  type InfrastructureResourceLifecycleAction,
  type InfrastructureResourceLifecycleDecision,
  type InfrastructureResourceLifecyclePolicy,
  type InfrastructureResourceLifecycleSnapshot,
  type InfrastructureResourceLifecycleState,
  type WarmRetentionMode,
  type WorkingHoursSchedule,
} from './lifecycleTypes.ts';
export {
  type DeferredWake,
  type DeferredWakeReason,
  planStaggeredWakes,
  type StaggeredWakeOptions,
  type StaggeredWakePlan,
  type StaggeredWakeRequest,
} from './staggeredWakes.ts';
