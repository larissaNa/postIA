import { z } from 'zod';

export const smartPlanningSchema = z.object({
  brandId: z.string().uuid(),
  objective: z.string().min(10).max(1000),
  postsCount: z.number().int().min(5).max(30),
  carouselsCount: z.number().int().min(2).max(15),
  storiesCount: z.number().int().min(2).max(15),
});

export type SmartPlanningInput = z.infer<typeof smartPlanningSchema>;
