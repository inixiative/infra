import { defineApiOperations } from '@inixiative/api-client/operation';
import { createCloudflarePagesProject } from './operations/createCloudflarePagesProject.ts';
import { fetchCloudflareAccounts } from './operations/fetchCloudflareAccounts.ts';
import { fetchCloudflarePagesProject } from './operations/fetchCloudflarePagesProject.ts';
import { updateCloudflarePagesProject } from './operations/updateCloudflarePagesProject.ts';
import { verifyCloudflareToken } from './operations/verifyCloudflareToken.ts';

export const cloudflareOperations = defineApiOperations({
  'accounts.list': fetchCloudflareAccounts,
  'tokens.verify': verifyCloudflareToken,
  'pagesProjects.read': fetchCloudflarePagesProject,
  'pagesProjects.create': createCloudflarePagesProject,
  'pagesProjects.update': updateCloudflarePagesProject,
});
