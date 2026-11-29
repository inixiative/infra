import { z } from 'zod';
import { railwayNamedResourceSchema } from './railwayNamedResourceSchema.ts';

export const railwayProjectSummarySchema = railwayNamedResourceSchema.extend({
  environments: z
    .object({ edges: z.array(z.object({ node: railwayNamedResourceSchema })) })
    .transform(({ edges }) => edges.map((edge) => edge.node)),
});
