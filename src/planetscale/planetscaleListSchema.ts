import { z } from 'zod';

export const planetscaleListSchema = <Item extends z.ZodType>(item: Item) =>
  z.object({ data: z.array(item), next_page: z.number().nullish() });
