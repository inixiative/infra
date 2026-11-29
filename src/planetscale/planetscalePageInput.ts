import { z } from 'zod';

const pageNumber = z.union([z.number().int().positive(), z.string().regex(/^[1-9]\d*$/)]);

export const planetscalePageInput = {
  page: pageNumber.optional(),
  per_page: pageNumber.optional(),
};
