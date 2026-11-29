import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { firecrackerInstanceSchema } from '../firecrackerInstanceSchema.ts';

export const fetchFirecrackerInstance = makeApiOperation({
  key: 'instance.read',
  idempotent: true,
  response: 'json',
  input: z.object({}),
  toRequest: () => ({ path: '' }),
  parse: ({ body }) => firecrackerInstanceSchema.parse(body),
});
