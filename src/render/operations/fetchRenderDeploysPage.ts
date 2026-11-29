import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderDeploySchema } from '../renderDeploySchema.ts';
import { renderListInputSchema } from '../renderListInputSchema.ts';
import { renderListPage } from '../renderListPage.ts';
import { renderPageLimit } from '../renderPageLimit.ts';

export const fetchRenderDeploysPage = makeApiOperation({
  key: 'deploys.list',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: renderListInputSchema.extend({ serviceId: z.string().min(1) }),
  toRequest: ({ serviceId, cursor, limit }) => ({
    path: 'services/:serviceId/deploys',
    headers: acceptJson,
    params: { serviceId },
    query: { ...(cursor ? { cursor } : {}), limit: limit ?? renderPageLimit },
  }),
  parse: ({ body }, { limit }) => renderListPage(body, 'deploy', renderDeploySchema, limit),
});
