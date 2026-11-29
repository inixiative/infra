import { z } from 'zod';

export const railwayServiceInstanceSchema = z
  .object({
    latestDeployment: z.object({ id: z.string().optional(), status: z.string() }).nullable(),
    domains: z.object({ serviceDomains: z.array(z.object({ domain: z.string().min(1) })) }),
    source: z.object({ repo: z.string().nullish() }).nullish(),
  })
  .transform(({ latestDeployment, domains, source }) => ({
    latestDeployment,
    domains: domains.serviceDomains.map((entry) => entry.domain),
    sourceRepo: source?.repo,
  }));
