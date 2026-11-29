import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { cloudflarePagesProjectSchema } from '../cloudflarePagesProjectSchema.ts';
import { readCloudflareError } from '../readCloudflareError.ts';
import { readCloudflareResult } from '../readCloudflareResult.ts';

export const createCloudflarePagesProject = makeApiOperation({
  key: 'pagesProjects.create',
  idempotent: false,
  response: 'json',
  readError: readCloudflareError,
  meta: {
    name: 'Create a Cloudflare Pages project from a GitHub repository',
    resourceKind: 'pagesProject',
  },
  input: z.object({
    accountId: z.string().min(1),
    projectName: z.string().min(1),
    githubOwner: z.string().min(1),
    githubRepo: z.string().min(1),
    productionBranch: z.string().min(1),
    rootDir: z.string(),
    buildCommand: z.string(),
    destinationDir: z.string(),
  }),
  toRequest: ({ accountId, projectName, productionBranch, ...project }) => ({
    path: 'accounts/:accountId/pages/projects',
    method: 'POST',
    params: { accountId },
    body: {
      name: projectName,
      production_branch: productionBranch,
      source: {
        type: 'github',
        config: {
          owner: project.githubOwner,
          repo_name: project.githubRepo,
          production_branch: productionBranch,
          pr_comments_enabled: true,
          deployments_enabled: true,
          production_deployment_enabled: true,
          preview_deployment_setting: 'all',
          preview_branch_includes: ['*'],
          preview_branch_excludes: [productionBranch],
          path_excludes: [],
          path_includes: ['*'],
        },
      },
      build_config: {
        build_command: project.buildCommand,
        destination_dir: project.destinationDir,
        root_dir: project.rootDir,
        web_analytics_tag: null,
        web_analytics_token: null,
      },
    },
  }),
  parse: (response) => readCloudflareResult(response, cloudflarePagesProjectSchema),
});
