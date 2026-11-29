export const planetscalePageQuery = ({ page, perPage }: { page?: number; perPage?: number }) => ({
  ...(page ? { page } : {}),
  ...(perPage ? { per_page: perPage } : {}),
});
