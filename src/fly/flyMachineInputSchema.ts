import { z } from 'zod';

export const flyMachineInputSchema = z.object({
  appName: z.string().min(1),
  machineId: z.string().min(1),
});
