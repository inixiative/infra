import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { slowRequestTimeoutMs } from '../../core/slowRequestTimeoutMs.ts';
import { planetscaleDatabaseSchema } from '../planetscaleDatabaseSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const createPlanetScaleDatabase = makeApiOperation({
  key: 'databases.create',
  idempotent: false,
  timeoutMs: slowRequestTimeoutMs,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Create a PlanetScale database', resourceKind: 'database' },
  input: z.object({
    organization: z.string().min(1),
    name: z.string().min(1),
    region: z.string().min(1).optional(),
    clusterSize: z.string().min(1),
    kind: z.enum(['mysql', 'postgresql']),
    replicas: z.number().int().min(0).optional(),
  }),
  toRequest: ({ organization, name, region, clusterSize, kind, replicas }) => ({
    path: 'organizations/:organization/databases',
    method: 'POST',
    params: { organization },
    body: { name, region, cluster_size: clusterSize, kind, replicas },
  }),
  parse: ({ body }) => planetscaleDatabaseSchema.parse(body),
});
