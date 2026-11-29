import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { cloudflarePagesProjectSchema } from '../cloudflarePagesProjectSchema.ts';
import { readCloudflareError } from '../readCloudflareError.ts';
import { readCloudflareResult } from '../readCloudflareResult.ts';

export const fetchCloudflarePagesProject = makeApiOperation({
  key: 'pagesProjects.read',
  idempotent: true,
  readableStatuses: [404],
  response: 'json',
  readError: readCloudflareError,
  meta: { name: 'Read a Cloudflare Pages project', resourceKind: 'pagesProject' },
  input: z.object({ accountId: z.string().min(1), projectName: z.string().min(1) }),
  toRequest: (params) => ({ path: 'accounts/:accountId/pages/projects/:projectName', params }),
  parse: (response) =>
    response.status === 404 ? null : readCloudflareResult(response, cloudflarePagesProjectSchema),
});
