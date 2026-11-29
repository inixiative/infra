import { RENDER_PLAN_TIERS } from './renderPlanTiers.ts';

const largestTier = RENDER_PLAN_TIERS[RENDER_PLAN_TIERS.length - 1];

export const renderPlanForMemoryMb = (memoryMb: number) =>
  RENDER_PLAN_TIERS.find((tier) => memoryMb <= tier.maxMemoryMb) ?? largestTier;
