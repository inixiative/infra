import type { ImplementedInfraProvider } from './contracts.ts';
import { IMPLEMENTED_INFRA_PROVIDERS } from './implementedInfraProviders.ts';

export const isImplementedInfraProvider = (
  value: string | null | undefined,
): value is ImplementedInfraProvider =>
  IMPLEMENTED_INFRA_PROVIDERS.some((provider) => provider === value);
