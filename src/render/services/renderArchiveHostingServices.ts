import type { ArchiveHostingServices } from '../../core/contracts.ts';
import { deployRenderArchiveImage } from './deployRenderArchiveImage.ts';
import { destroyRenderArchiveService } from './destroyRenderArchiveService.ts';
import { fetchRenderArchiveDatabaseReadiness } from './fetchRenderArchiveDatabaseReadiness.ts';
import { fetchRenderArchiveImageDeployStatus } from './fetchRenderArchiveImageDeployStatus.ts';
import { fetchRenderArchiveServiceFailureStatus } from './fetchRenderArchiveServiceFailureStatus.ts';
import { fetchRenderArchiveServiceReadiness } from './fetchRenderArchiveServiceReadiness.ts';
import { fetchRenderWorkspaces } from './fetchRenderWorkspaces.ts';
import { provisionRenderArchiveDatabase } from './provisionRenderArchiveDatabase.ts';
import { provisionRenderArchiveService } from './provisionRenderArchiveService.ts';
import { restoreRenderArchiveImage } from './restoreRenderArchiveImage.ts';

export const renderArchiveHostingServices = {
  fetchWorkspaces: fetchRenderWorkspaces,
  provisionDatabase: provisionRenderArchiveDatabase,
  fetchDatabaseReadiness: fetchRenderArchiveDatabaseReadiness,
  provisionService: provisionRenderArchiveService,
  fetchServiceReadiness: fetchRenderArchiveServiceReadiness,
  fetchServiceFailureStatus: fetchRenderArchiveServiceFailureStatus,
  deployImage: deployRenderArchiveImage,
  restoreImage: restoreRenderArchiveImage,
  fetchImageDeployStatus: fetchRenderArchiveImageDeployStatus,
  destroyService: destroyRenderArchiveService,
} satisfies ArchiveHostingServices;
