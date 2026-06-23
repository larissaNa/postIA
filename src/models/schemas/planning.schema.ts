import { z } from 'zod';

export const contentPlanSchema = z.object({
  brandId: z.string().uuid(),
  objective: z.string().min(1).max(500),
  periodDays: z.enum(['7', '15', '30']).transform(Number),
});

export type ContentPlanInput = z.infer<typeof contentPlanSchema>;
