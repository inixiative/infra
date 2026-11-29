import type { z } from 'zod';
import type { vercelGitNamespaceSchema } from './vercelGitNamespaceSchema.ts';

export type VercelGitNamespace = z.infer<typeof vercelGitNamespaceSchema>;
