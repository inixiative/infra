import type { ArchiveHostingServices } from '../../core/contracts.ts';
import { fetchRailwayWorkspaces } from '../operations/fetchRailwayWorkspaces.ts';
import { deployRailwayArchiveImage } from './deployRailwayArchiveImage.ts';
import { destroyRailwayArchiveService } from './destroyRailwayArchiveService.ts';
import { fetchRailwayArchiveDatabaseReadiness } from './fetchRailwayArchiveDatabaseReadiness.ts';
import { fetchRailwayArchiveImageDeployStatus } from './fetchRailwayArchiveImageDeployStatus.ts';
import { fetchRailwayArchiveServiceFailureStatus } from './fetchRailwayArchiveServiceFailureStatus.ts';
import { fetchRailwayArchiveServiceReadiness } from './fetchRailwayArchiveServiceReadiness.ts';
import { provisionRailwayArchiveDatabase } from './provisionRailwayArchiveDatabase.ts';
import { provisionRailwayArchiveService } from './provisionRailwayArchiveService.ts';
import { restoreRailwayArchiveImage } from './restoreRailwayArchiveImage.ts';

export const railwayArchiveHostingServices = {
  fetchWorkspaces: (client, options?) => fetchRailwayWorkspaces(client, {}, options),
  provisionDatabase: provisionRailwayArchiveDatabase,
  fetchDatabaseReadiness: fetchRailwayArchiveDatabaseReadiness,
  provisionService: provisionRailwayArchiveService,
  fetchServiceReadiness: fetchRailwayArchiveServiceReadiness,
  fetchServiceFailureStatus: fetchRailwayArchiveServiceFailureStatus,
  deployImage: deployRailwayArchiveImage,
  restoreImage: restoreRailwayArchiveImage,
  fetchImageDeployStatus: fetchRailwayArchiveImageDeployStatus,
  destroyService: destroyRailwayArchiveService,
} satisfies ArchiveHostingServices;
