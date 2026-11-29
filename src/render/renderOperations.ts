import { defineApiOperations } from '@inixiative/api-client/operation';
import { createRenderDeploy } from './operations/createRenderDeploy.ts';
import { createRenderPostgres } from './operations/createRenderPostgres.ts';
import { createRenderService } from './operations/createRenderService.ts';
import { deleteRenderPostgres } from './operations/deleteRenderPostgres.ts';
import { deleteRenderService } from './operations/deleteRenderService.ts';
import { fetchRenderDeploy } from './operations/fetchRenderDeploy.ts';
import { fetchRenderDeploysPage } from './operations/fetchRenderDeploysPage.ts';
import { fetchRenderOwnersPage } from './operations/fetchRenderOwnersPage.ts';
import { fetchRenderPostgres } from './operations/fetchRenderPostgres.ts';
import { fetchRenderPostgresConnectionInfo } from './operations/fetchRenderPostgresConnectionInfo.ts';
import { fetchRenderPostgresPage } from './operations/fetchRenderPostgresPage.ts';
import { fetchRenderService } from './operations/fetchRenderService.ts';
import { fetchRenderServicesPage } from './operations/fetchRenderServicesPage.ts';
import { resumeRenderService } from './operations/resumeRenderService.ts';
import { suspendRenderService } from './operations/suspendRenderService.ts';
import { updateRenderService } from './operations/updateRenderService.ts';

export const renderOperations = defineApiOperations({
  'owners.list': fetchRenderOwnersPage,
  'postgres.list': fetchRenderPostgresPage,
  'postgres.create': createRenderPostgres,
  'postgres.read': fetchRenderPostgres,
  'postgres.readConnectionInfo': fetchRenderPostgresConnectionInfo,
  'postgres.delete': deleteRenderPostgres,
  'services.list': fetchRenderServicesPage,
  'services.create': createRenderService,
  'services.read': fetchRenderService,
  'services.update': updateRenderService,
  'services.suspend': suspendRenderService,
  'services.resume': resumeRenderService,
  'services.delete': deleteRenderService,
  'deploys.list': fetchRenderDeploysPage,
  'deploys.create': createRenderDeploy,
  'deploys.read': fetchRenderDeploy,
});
