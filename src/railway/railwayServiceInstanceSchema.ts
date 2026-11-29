import { z } from 'zod';

const preDeployCommandSchema = z.union([z.string(), z.array(z.string())]).nullish();

export const railwayServiceInstanceSchema = z
  .object({
    latestDeployment: z.object({ id: z.string().optional(), status: z.string() }).nullable(),
    domains: z.object({ serviceDomains: z.array(z.object({ domain: z.string().min(1) })) }),
    source: z.object({ repo: z.string().nullish(), image: z.string().nullish() }).nullish(),
    preDeployCommand: preDeployCommandSchema,
  })
  .transform(({ latestDeployment, domains, source, preDeployCommand }) => ({
    latestDeployment,
    domains: domains.serviceDomains.map((entry) => entry.domain),
    sourceRepo: source?.repo ?? undefined,
    sourceImage: source?.image ?? undefined,
    preDeployCommand:
      typeof preDeployCommand === 'string' ? [preDeployCommand] : (preDeployCommand ?? []),
  }));
