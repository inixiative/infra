import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { infisicalOrganizationSchema } from '../infisicalOrganizationSchema.ts';
import { readInfisicalError } from '../readInfisicalError.ts';

// why: not in Infisical's OpenAPI; the same user route as organizations.list, by id.
export const fetchInfisicalOrganization = makeApiOperation({
  key: 'organizations.read',
  idempotent: true,
  response: 'json',
  readError: readInfisicalError,
  meta: { name: 'Read an Infisical organization', resourceKind: 'organization' },
  input: z.object({ organizationId: z.string().min(1) }),
  toRequest: (params) => ({ path: 'v1/organization/:organizationId', params }),
  parse: ({ body }) =>
    z.object({ organization: infisicalOrganizationSchema }).parse(body).organization,
});
