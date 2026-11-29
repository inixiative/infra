import type { z } from 'zod';
import type { infisicalOrganizationSchema } from './infisicalOrganizationSchema.ts';

export type InfisicalOrganization = z.infer<typeof infisicalOrganizationSchema>;
