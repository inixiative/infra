import { defineApiOperations } from '@inixiative/api-client/operation';
import { createVercelCustomEnvironment } from './operations/createVercelCustomEnvironment.ts';
import { createVercelDeployment } from './operations/createVercelDeployment.ts';
import { createVercelEnvVar } from './operations/createVercelEnvVar.ts';
import { createVercelProject } from './operations/createVercelProject.ts';
import { fetchVercelDeployment } from './operations/fetchVercelDeployment.ts';
import { fetchVercelGitNamespaces } from './operations/fetchVercelGitNamespaces.ts';
import { fetchVercelProject } from './operations/fetchVercelProject.ts';
import { fetchVercelTeams } from './operations/fetchVercelTeams.ts';
import { linkVercelProjectRepository } from './operations/linkVercelProjectRepository.ts';
import { updateVercelProject } from './operations/updateVercelProject.ts';

export const vercelOperations = defineApiOperations({
  'teams.list': fetchVercelTeams,
  'projects.read': fetchVercelProject,
  'projects.create': createVercelProject,
  'projects.update': updateVercelProject,
  'projects.link': linkVercelProjectRepository,
  'customEnvironments.create': createVercelCustomEnvironment,
  'gitNamespaces.list': fetchVercelGitNamespaces,
  'envVars.create': createVercelEnvVar,
  'deployments.create': createVercelDeployment,
  'deployments.read': fetchVercelDeployment,
});
