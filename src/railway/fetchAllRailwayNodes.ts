import { graphqlConnectionKeys } from '@inixiative/api-client/graphql';
import { fetchAllApiPages } from '../core/fetchAllApiPages.ts';

const railwayPagination = {
  strategy: 'cursor',
  keys: graphqlConnectionKeys,
  pageSize: 100,
} as const;

export const fetchAllRailwayNodes = <Node>(
  fetchPage: (page: { readonly after?: string; readonly first: number }) => Promise<{
    readonly nodes: Node[];
  }>,
) =>
  fetchAllApiPages<Node>(railwayPagination, (request) =>
    fetchPage({
      after: typeof request.after === 'string' ? request.after : undefined,
      first: Number(request.first),
    }),
  );
