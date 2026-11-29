import { defineApiOperations } from '@inixiative/api-client/operation';
import { createInfisicalEnvironment } from './operations/createInfisicalEnvironment.ts';
import { createInfisicalFolder } from './operations/createInfisicalFolder.ts';
import { createInfisicalProject } from './operations/createInfisicalProject.ts';
import { createInfisicalRailwayConnection } from './operations/createInfisicalRailwayConnection.ts';
import { createInfisicalRailwaySync } from './operations/createInfisicalRailwaySync.ts';
import { createInfisicalSecretImport } from './operations/createInfisicalSecretImport.ts';
import { createInfisicalVercelConnection } from './operations/createInfisicalVercelConnection.ts';
import { createInfisicalVercelSync } from './operations/createInfisicalVercelSync.ts';
import { deleteInfisicalEnvironment } from './operations/deleteInfisicalEnvironment.ts';
import { deleteInfisicalVercelSync } from './operations/deleteInfisicalVercelSync.ts';
import { fetchInfisicalFolders } from './operations/fetchInfisicalFolders.ts';
import { fetchInfisicalOrganization } from './operations/fetchInfisicalOrganization.ts';
import { fetchInfisicalOrganizations } from './operations/fetchInfisicalOrganizations.ts';
import { fetchInfisicalProject } from './operations/fetchInfisicalProject.ts';
import { fetchInfisicalProjects } from './operations/fetchInfisicalProjects.ts';
import { fetchInfisicalRailwayConnections } from './operations/fetchInfisicalRailwayConnections.ts';
import { fetchInfisicalRailwaySyncs } from './operations/fetchInfisicalRailwaySyncs.ts';
import { fetchInfisicalSecret } from './operations/fetchInfisicalSecret.ts';
import { fetchInfisicalSecretImports } from './operations/fetchInfisicalSecretImports.ts';
import { fetchInfisicalSecrets } from './operations/fetchInfisicalSecrets.ts';
import { fetchInfisicalVercelConnections } from './operations/fetchInfisicalVercelConnections.ts';
import { fetchInfisicalVercelSyncs } from './operations/fetchInfisicalVercelSyncs.ts';
import { setInfisicalSecrets } from './operations/setInfisicalSecrets.ts';
import { updateInfisicalEnvironment } from './operations/updateInfisicalEnvironment.ts';
import { updateInfisicalProject } from './operations/updateInfisicalProject.ts';

export const infisicalOperations = defineApiOperations({
  'organizations.list': fetchInfisicalOrganizations,
  'organizations.read': fetchInfisicalOrganization,
  'projects.list': fetchInfisicalProjects,
  'projects.read': fetchInfisicalProject,
  'projects.create': createInfisicalProject,
  'projects.update': updateInfisicalProject,
  'environments.create': createInfisicalEnvironment,
  'environments.update': updateInfisicalEnvironment,
  'environments.delete': deleteInfisicalEnvironment,
  'folders.list': fetchInfisicalFolders,
  'folders.create': createInfisicalFolder,
  'secretImports.list': fetchInfisicalSecretImports,
  'secretImports.create': createInfisicalSecretImport,
  'secrets.list': fetchInfisicalSecrets,
  'secrets.read': fetchInfisicalSecret,
  'secrets.set': setInfisicalSecrets,
  'railwayConnections.list': fetchInfisicalRailwayConnections,
  'railwayConnections.create': createInfisicalRailwayConnection,
  'vercelConnections.list': fetchInfisicalVercelConnections,
  'vercelConnections.create': createInfisicalVercelConnection,
  'railwaySyncs.list': fetchInfisicalRailwaySyncs,
  'railwaySyncs.create': createInfisicalRailwaySync,
  'vercelSyncs.list': fetchInfisicalVercelSyncs,
  'vercelSyncs.create': createInfisicalVercelSync,
  'vercelSyncs.delete': deleteInfisicalVercelSync,
});
