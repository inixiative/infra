import { z } from 'zod';

export const planetscaleBranchParams = {
  organization: z.string().min(1),
  database: z.string().min(1),
  branch: z.string().min(1),
};
