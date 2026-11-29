import type { ArchiveHostingProvider, ArchiveHostingServices } from './core/contracts.ts';
import { railwayArchiveHostingServices } from './railway/services/railwayArchiveHostingServices.ts';
import { renderArchiveHostingServices } from './render/services/renderArchiveHostingServices.ts';

export const archiveHostingServicesByProvider = {
  railway: railwayArchiveHostingServices,
  render: renderArchiveHostingServices,
} satisfies Record<ArchiveHostingProvider, ArchiveHostingServices>;
