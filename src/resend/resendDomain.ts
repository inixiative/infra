import type { z } from 'zod';
import type { resendDomainSchema } from './resendDomainSchema.ts';

export type ResendDomain = z.infer<typeof resendDomainSchema>;
