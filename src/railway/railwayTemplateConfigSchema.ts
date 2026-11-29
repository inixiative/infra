import { z } from 'zod';

export const railwayTemplateConfigSchema = z.record(z.string(), z.unknown());
