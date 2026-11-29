import type { ArchiveHostingDriver, InfrastructureResourceDriver } from './core/contracts.ts';
import type { ArchiveHostingProvider, ImplementedInfraProvider } from './core/providers.ts';
import { firecrackerInfrastructureResourceDriver } from './firecracker/firecrackerInfrastructureResourceDriver.ts';
import { flyInfrastructureResourceDriver } from './fly/flyInfrastructureResourceDriver.ts';
import { railwayArchiveDriver } from './railway/railwayArchiveDriver.ts';
import { railwayInfrastructureResourceDriver } from './railway/railwayInfrastructureResourceDriver.ts';
import { renderArchiveDriver } from './render/renderArchiveDriver.ts';
import { renderInfrastructureResourceDriver } from './render/renderInfrastructureResourceDriver.ts';

export const INFRASTRUCTURE_RESOURCE_DRIVERS: Readonly<
  Record<ImplementedInfraProvider, InfrastructureResourceDriver>
> = {
  railway: railwayInfrastructureResourceDriver,
  render: renderInfrastructureResourceDriver,
  fly: flyInfrastructureResourceDriver,
  firecracker: firecrackerInfrastructureResourceDriver,
};

export const ARCHIVE_HOSTING_DRIVERS: Readonly<
  Record<ArchiveHostingProvider, ArchiveHostingDriver>
> = {
  railway: railwayArchiveDriver,
  render: renderArchiveDriver,
};

export const infrastructureResourceDriverForProvider = (
  provider: ImplementedInfraProvider,
): InfrastructureResourceDriver => INFRASTRUCTURE_RESOURCE_DRIVERS[provider];

export const archiveHostingDriverForProvider = (
  provider: ArchiveHostingProvider,
): ArchiveHostingDriver => ARCHIVE_HOSTING_DRIVERS[provider];
