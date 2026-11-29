import {
  type ApiPagination,
  collectPages,
  iterateApiPages,
} from '@inixiative/api-client/http/pagination';

export const fetchAllApiPages = <T>(
  pagination: ApiPagination,
  fetchPage: (request: Record<string, string | number>) => Promise<unknown>,
): Promise<T[]> =>
  collectPages((walk) => iterateApiPages<unknown, T>(pagination, { ...walk, fetchPage }), {});
