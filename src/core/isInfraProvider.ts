import type { InfraProviderId } from './contracts.ts';
import { INFRA_PROVIDERS } from './infraProviders.ts';

export const isInfraProvider = (value: string | null | undefined): value is InfraProviderId =>
  typeof value === 'string' && Object.hasOwn(INFRA_PROVIDERS, value);
