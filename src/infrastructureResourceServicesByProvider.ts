import type { ImplementedInfraProvider, InfrastructureResourceServices } from './core/contracts.ts';
import { firecrackerInfrastructureResourceServices } from './firecracker/services/firecrackerInfrastructureResourceServices.ts';
import { flyInfrastructureResourceServices } from './fly/services/flyInfrastructureResourceServices.ts';
import { railwayInfrastructureResourceServices } from './railway/services/railwayInfrastructureResourceServices.ts';
import { renderInfrastructureResourceServices } from './render/services/renderInfrastructureResourceServices.ts';

export const infrastructureResourceServicesByProvider = {
  railway: railwayInfrastructureResourceServices,
  render: renderInfrastructureResourceServices,
  fly: flyInfrastructureResourceServices,
  firecracker: firecrackerInfrastructureResourceServices,
} satisfies Record<ImplementedInfraProvider, InfrastructureResourceServices>;
