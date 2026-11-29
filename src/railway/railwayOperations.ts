import { defineApiOperations } from '@inixiative/api-client/operation';
import { commitRailwayEnvironmentPatch } from './operations/commitRailwayEnvironmentPatch.ts';
import { createRailwayBucket } from './operations/createRailwayBucket.ts';
import { createRailwayDeploymentTrigger } from './operations/createRailwayDeploymentTrigger.ts';
import { createRailwayEnvironment } from './operations/createRailwayEnvironment.ts';
import { createRailwayProject } from './operations/createRailwayProject.ts';
import { createRailwayService } from './operations/createRailwayService.ts';
import { createRailwayServiceDomain } from './operations/createRailwayServiceDomain.ts';
import { createRailwayVolume } from './operations/createRailwayVolume.ts';
import { deleteRailwayEnvironment } from './operations/deleteRailwayEnvironment.ts';
import { deleteRailwayService } from './operations/deleteRailwayService.ts';
import { deployRailwayServiceInstance } from './operations/deployRailwayServiceInstance.ts';
import { deployRailwayServiceLatestCommit } from './operations/deployRailwayServiceLatestCommit.ts';
import { deployRailwayTemplate } from './operations/deployRailwayTemplate.ts';
import { fetchRailwayBucketCredentials } from './operations/fetchRailwayBucketCredentials.ts';
import { fetchRailwayBucketsPage } from './operations/fetchRailwayBucketsPage.ts';
import { fetchRailwayDeployment } from './operations/fetchRailwayDeployment.ts';
import { fetchRailwayDeploymentTriggersPage } from './operations/fetchRailwayDeploymentTriggersPage.ts';
import { fetchRailwayEnvironmentConfig } from './operations/fetchRailwayEnvironmentConfig.ts';
import { fetchRailwayEnvironmentsPage } from './operations/fetchRailwayEnvironmentsPage.ts';
import { fetchRailwayProjectsPage } from './operations/fetchRailwayProjectsPage.ts';
import { fetchRailwayService } from './operations/fetchRailwayService.ts';
import { fetchRailwayServiceInstance } from './operations/fetchRailwayServiceInstance.ts';
import { fetchRailwayServicesPage } from './operations/fetchRailwayServicesPage.ts';
import { fetchRailwayServiceVariables } from './operations/fetchRailwayServiceVariables.ts';
import { fetchRailwayTemplate } from './operations/fetchRailwayTemplate.ts';
import { fetchRailwayUserWorkspaces } from './operations/fetchRailwayUserWorkspaces.ts';
import { fetchRailwayVolumeInstancesPage } from './operations/fetchRailwayVolumeInstancesPage.ts';
import { fetchRailwayVolumesPage } from './operations/fetchRailwayVolumesPage.ts';
import { fetchRailwayWorkflowStatus } from './operations/fetchRailwayWorkflowStatus.ts';
import { fetchRailwayWorkspaces } from './operations/fetchRailwayWorkspaces.ts';
import { renameRailwayEnvironment } from './operations/renameRailwayEnvironment.ts';
import { renameRailwayService } from './operations/renameRailwayService.ts';
import { renameRailwayVolume } from './operations/renameRailwayVolume.ts';
import { scheduleRailwayProjectDelete } from './operations/scheduleRailwayProjectDelete.ts';
import { stopRailwayDeployment } from './operations/stopRailwayDeployment.ts';
import { updateRailwayServiceInstance } from './operations/updateRailwayServiceInstance.ts';
import { upsertRailwayServiceVariables } from './operations/upsertRailwayServiceVariables.ts';

export const railwayOperations = defineApiOperations({
  'bucketCredentials.read': fetchRailwayBucketCredentials,
  'buckets.create': createRailwayBucket,
  'buckets.list': fetchRailwayBucketsPage,
  'deploymentTriggers.create': createRailwayDeploymentTrigger,
  'deploymentTriggers.list': fetchRailwayDeploymentTriggersPage,
  'deployments.read': fetchRailwayDeployment,
  'deployments.stop': stopRailwayDeployment,
  'environments.commitPatch': commitRailwayEnvironmentPatch,
  'environments.create': createRailwayEnvironment,
  'environments.delete': deleteRailwayEnvironment,
  'environments.list': fetchRailwayEnvironmentsPage,
  'environments.readConfig': fetchRailwayEnvironmentConfig,
  'environments.rename': renameRailwayEnvironment,
  'projects.create': createRailwayProject,
  'projects.list': fetchRailwayProjectsPage,
  'projects.scheduleDelete': scheduleRailwayProjectDelete,
  'serviceDomains.create': createRailwayServiceDomain,
  'serviceInstances.deploy': deployRailwayServiceInstance,
  'serviceInstances.deployLatestCommit': deployRailwayServiceLatestCommit,
  'serviceInstances.read': fetchRailwayServiceInstance,
  'serviceInstances.update': updateRailwayServiceInstance,
  'services.create': createRailwayService,
  'services.delete': deleteRailwayService,
  'services.list': fetchRailwayServicesPage,
  'services.read': fetchRailwayService,
  'services.rename': renameRailwayService,
  'templates.deploy': deployRailwayTemplate,
  'templates.read': fetchRailwayTemplate,
  'userWorkspaces.list': fetchRailwayUserWorkspaces,
  'variables.read': fetchRailwayServiceVariables,
  'variables.upsert': upsertRailwayServiceVariables,
  'volumeInstances.list': fetchRailwayVolumeInstancesPage,
  'volumes.create': createRailwayVolume,
  'volumes.list': fetchRailwayVolumesPage,
  'volumes.rename': renameRailwayVolume,
  'workflows.read': fetchRailwayWorkflowStatus,
  'workspaces.list': fetchRailwayWorkspaces,
});
