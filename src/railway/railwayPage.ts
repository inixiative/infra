import { ApiError } from '@inixiative/api-client';
import { z } from 'zod';

const connectionSchema = z.object({
  edges: z.array(z.object({ node: z.unknown() })),
  pageInfo: z
    .object({ hasNextPage: z.boolean().optional(), endCursor: z.string().nullish() })
    .optional(),
});

export const railwayPage = <Node>(
  owner: unknown,
  connection: string,
  node: { parse: (value: unknown) => Node },
) => {
  if (owner === null || owner === undefined) throw new ApiError('provider_not_found');
  const { edges, pageInfo } = connectionSchema.parse(
    z.record(z.string(), z.unknown()).parse(owner)[connection],
  );
  return {
    nodes: edges.map((edge) => node.parse(edge.node)),
    pageInfo: { hasNextPage: pageInfo?.hasNextPage ?? false, endCursor: pageInfo?.endCursor },
  };
};
