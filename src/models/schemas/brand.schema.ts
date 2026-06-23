import { z } from 'zod';

export const brandSchema = z.object({
  name: z.string().min(2).max(100),
  niche: z.string().min(2).max(150),
  targetAudience: z.string().min(10).max(500),
  toneOfVoice: z.string().min(2).max(300),
  marketingGoals: z.string().min(10).max(1000),
});

export type BrandInput = z.infer<typeof brandSchema>;
