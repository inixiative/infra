export type RenderPlanId = 'starter' | 'standard' | 'pro' | 'pro_plus' | 'pro_max' | 'pro_ultra';

export type RenderPlanTier = {
  readonly id: RenderPlanId;
  readonly maxMemoryMb: number;
  readonly monthlyUsd: number;
};
