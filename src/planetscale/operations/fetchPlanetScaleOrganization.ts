import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { planetscaleOrganizationSchema } from '../planetscaleOrganizationSchema.ts';
import { readPlanetScaleError } from '../readPlanetScaleError.ts';

export const fetchPlanetScaleOrganization = makeApiOperation({
  key: 'organizations.read',
  idempotent: true,
  response: 'json',
  readError: readPlanetScaleError,
  meta: { name: 'Read a PlanetScale organization', resourceKind: 'organization' },
  input: z.object({ organization: z.string().min(1) }),
  toRequest: ({ organization }) => ({
    path: 'organizations/:organization',
    params: { organization },
  }),
  parse: ({ body }) => planetscaleOrganizationSchema.parse(body),
});
