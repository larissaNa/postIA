import { z } from 'zod';

export const generateStorySchema = z.object({
  brandId: z.string().uuid(),
  theme: z.string().min(1).max(500),
  storyCount: z.number().int().min(3).max(8),
});

export type GenerateStoryInput = z.infer<typeof generateStorySchema>;
