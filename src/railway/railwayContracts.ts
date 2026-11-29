import type { z } from 'zod';
import type { railwayBucketCredentialsSchema } from './railwayBucketCredentialsSchema.ts';
import type { railwayNamedResourceSchema } from './railwayNamedResourceSchema.ts';
import type { railwayProjectSummarySchema } from './railwayProjectSummarySchema.ts';
import type { railwayServiceInstanceSchema } from './railwayServiceInstanceSchema.ts';

export type RailwayNamedResource = z.output<typeof railwayNamedResourceSchema>;
export type RailwayProjectSummary = z.output<typeof railwayProjectSummarySchema>;
export type RailwayServiceInstanceInfo = z.output<typeof railwayServiceInstanceSchema>;
export type RailwayBucketCredentials = z.output<typeof railwayBucketCredentialsSchema>;
