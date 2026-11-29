import type { RenderPlanTier } from './renderContracts.ts';

export const RENDER_PLAN_TIERS: readonly RenderPlanTier[] = [
  { id: 'starter', maxMemoryMb: 512, monthlyUsd: 7 },
  { id: 'standard', maxMemoryMb: 2048, monthlyUsd: 25 },
  { id: 'pro', maxMemoryMb: 4096, monthlyUsd: 85 },
  { id: 'pro_plus', maxMemoryMb: 8192, monthlyUsd: 175 },
  { id: 'pro_max', maxMemoryMb: 16_384, monthlyUsd: 225 },
  { id: 'pro_ultra', maxMemoryMb: 32_768, monthlyUsd: 450 },
];
