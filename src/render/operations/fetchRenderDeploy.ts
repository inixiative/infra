import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { readRenderError } from '../readRenderError.ts';
import { renderDeploySchema } from '../renderDeploySchema.ts';

export const fetchRenderDeploy = makeApiOperation({
  key: 'deploys.read',
  idempotent: true,
  response: 'json',
  readError: readRenderError,
  input: z.object({ serviceId: z.string().min(1), deployId: z.string().min(1) }),
  toRequest: ({ serviceId, deployId }) => ({
    path: 'services/:serviceId/deploys/:deployId',
    headers: acceptJson,
    params: { serviceId, deployId },
  }),
  parse: ({ body }) => renderDeploySchema.parse(body),
});
