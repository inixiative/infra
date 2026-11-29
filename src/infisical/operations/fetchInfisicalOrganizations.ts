import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalOrganizationSchema } from '../infisicalOrganizationSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

// why: not in Infisical's OpenAPI; it is the call the Infisical CLI makes for a user's organizations (Infisical/cli packages/api/api.go).
export const fetchInfisicalOrganizations = makeApiOperation({
  key: 'organizations.list',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: {
    name: 'List the Infisical organizations a user belongs to',
    resourceKind: 'organization',
  },
  input: z.object({}),
  toRequest: () => ({ path: 'v1/organization' }),
  parse: ({ body }) =>
    z.object({ organizations: z.array(infisicalOrganizationSchema) }).parse(body).organizations,
});
