import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleDatabaseSchema } from '../planetscaleDatabaseSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleDatabase = makeApiOperation({
  key: 'databases.read',
  idempotent: true,
  readableStatuses: [404],
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Read a PlanetScale database', resourceKind: 'database' },
  input: z.object({ organization: z.string().min(1), database: z.string().min(1) }),
  toRequest: (params) => ({ path: 'organizations/:organization/databases/:database', params }),
  parse: ({ status, body }) => (status === 404 ? null : planetscaleDatabaseSchema.parse(body)),
});
