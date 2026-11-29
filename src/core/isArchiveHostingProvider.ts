import { ARCHIVE_HOSTING_PROVIDERS } from './archiveHostingProviders.ts';
import type { ArchiveHostingProvider } from './contracts.ts';

export const isArchiveHostingProvider = (
  value: string | null | undefined,
): value is ArchiveHostingProvider =>
  ARCHIVE_HOSTING_PROVIDERS.some((provider) => provider === value);
