import { fetchAllApiPages } from '@inixiative/api-client/http/pagination';
import { renderPageLimit } from './renderPageLimit.ts';

const renderPagination = {
  strategy: 'cursor',
  keys: { cursor: 'cursor', pageSize: 'limit', data: 'items', nextCursor: 'nextCursor' },
  pageSize: renderPageLimit,
} as const;

export const fetchAllRenderItems = <Item>(
  fetchPage: (page: { readonly cursor?: string; readonly limit: number }) => Promise<{
    readonly items: Item[];
    readonly nextCursor: string | null;
  }>,
) =>
  fetchAllApiPages<unknown, Item>(renderPagination, {
    fetchPage: (request) =>
      fetchPage({
        cursor: typeof request.cursor === 'string' ? request.cursor : undefined,
        limit: Number(request.limit),
      }),
  });
