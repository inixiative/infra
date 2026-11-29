import type { ArchiveDeployment } from '../../core/contracts.ts';

export const renderArchiveDatabaseName = (deployment: ArchiveDeployment) => `${deployment.name}-db`;
