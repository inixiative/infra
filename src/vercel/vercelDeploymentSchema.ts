import { z } from 'zod';

export const vercelDeploymentSchema = z
  .object({
    id: z.string(),
    url: z.string(),
    readyState: z.string(),
    projectId: z.string(),
    ownerId: z.string(),
    target: z.string().nullish(),
    aliasAssigned: z.union([z.boolean(), z.number()]).nullish(),
    aliasError: z.object({ code: z.string().optional(), message: z.string().optional() }).nullish(),
    gitSource: z.object({ sha: z.string().optional() }).passthrough().nullish(),
  })
  .transform(({ aliasAssigned, aliasError, gitSource, target, ...deployment }) => ({
    ...deployment,
    target: target ?? null,
    aliasAssigned: Boolean(aliasAssigned),
    aliasError: aliasError ?? null,
    gitSourceSha: gitSource?.sha ?? null,
  }));
