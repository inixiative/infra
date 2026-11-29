import type { InfraProviderDescriptor, InfraProviderId } from './contracts.ts';
import { INFRA_PROVIDERS } from './infraProviders.ts';

export const infraProviderDescriptor = (provider: InfraProviderId): InfraProviderDescriptor =>
  INFRA_PROVIDERS[provider];
