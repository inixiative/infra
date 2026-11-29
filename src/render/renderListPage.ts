import { z } from 'zod';
import { renderPageLimit } from './renderPageLimit.ts';

const entrySchema = z.object({ cursor: z.string().optional() }).catchall(z.unknown());

export const renderListPage = <Item>(
  body: unknown,
  key: string,
  item: { parse: (value: unknown) => Item },
  limit = renderPageLimit,
) => {
  const entries = z.array(entrySchema).parse(body);
  const last = entries.at(-1)?.cursor;
  return {
    items: entries.map((entry) => item.parse(entry[key])),
    nextCursor: entries.length === limit && last ? last : null,
  };
};
