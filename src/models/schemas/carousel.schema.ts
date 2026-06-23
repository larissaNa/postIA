import { z } from 'zod';

export const generateCarouselSchema = z.object({
  brandId: z.string().uuid(),
  theme: z.string().min(3).max(500),
});

export type GenerateCarouselInput = z.infer<typeof generateCarouselSchema>;
