import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { cloudflarePagesEnvVarsSchema } from '../cloudflarePagesEnvVarsSchema.ts';
import { cloudflarePagesProjectSchema } from '../cloudflarePagesProjectSchema.ts';
import { readCloudflareError } from '../readCloudflareError.ts';
import { readCloudflareResult } from '../readCloudflareResult.ts';

export const updateCloudflarePagesProject = makeApiOperation({
  key: 'pagesProjects.update',
  idempotent: true,
  response: 'json',
  readError: readCloudflareError,
  meta: { name: 'Update a Cloudflare Pages project', resourceKind: 'pagesProject' },
  input: z.object({
    accountId: z.string().min(1),
    projectName: z.string().min(1),
    productionBranch: z.string().min(1).optional(),
    deploymentEnvVars: z
      .object({
        production: cloudflarePagesEnvVarsSchema.optional(),
        preview: cloudflarePagesEnvVarsSchema.optional(),
      })
      .optional(),
  }),
  toRequest: ({ accountId, projectName, productionBranch, deploymentEnvVars = {} }) => ({
    path: 'accounts/:accountId/pages/projects/:projectName',
    method: 'PATCH',
    params: { accountId, projectName },
    body: {
      production_branch: productionBranch,
      deployment_configs: Object.fromEntries(
        Object.entries(deploymentEnvVars).map(([environment, envVars]) => [
          environment,
          { env_vars: envVars },
        ]),
      ),
    },
  }),
  parse: (response) => readCloudflareResult(response, cloudflarePagesProjectSchema),
});
