import { z } from 'zod';

// why: ids become host file names and API path segments, so a dot pair or a separator is refused.
export const firecrackerIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9._-]+$/)
  .refine((value) => !value.includes('..'));
