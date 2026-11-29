import type { ApiPagination } from '@inixiative/api-client/http/pagination';

export const planetscalePagination = {
  strategy: 'page',
  keys: { page: 'page', pageSize: 'per_page', data: 'data', nextPage: 'next_page' },
  pageSize: 25,
} satisfies ApiPagination;
