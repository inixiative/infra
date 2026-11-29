import { makeApiOperation } from '@inixiative/api-client/operation';
import { z } from 'zod';
import { acceptJson } from '../../core/acceptJson.ts';
import { firecrackerInstanceSchema } from '../firecrackerInstanceSchema.ts';

export const fetchFirecrackerInstance = makeApiOperation({
  key: 'instance.read',
  idempotent: true,
  response: 'json',
  input: z.object({}),
  toRequest: () => ({ path: '', headers: acceptJson }),
  parse: ({ body }) => firecrackerInstanceSchema.parse(body),
});
