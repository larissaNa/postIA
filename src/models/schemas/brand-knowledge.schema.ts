import { z } from 'zod';

export const brandKnowledgeSchema = z.object({
  brandId: z.string().uuid(),
  description: z.string().min(10).max(2000),
  differentials: z.string().min(10).max(1000),
  products: z.string().min(10).max(1000),
  services: z.string().min(10).max(1000),
  faq: z.string().min(10).max(2000),
  competitors: z.string().min(10).max(1000),
  brandPersonality: z.string().min(10).max(1000),
  forbiddenTerms: z.string().min(3).max(1000),
  preferredTerms: z.string().min(3).max(1000),
});

export type BrandKnowledgeInput = z.infer<typeof brandKnowledgeSchema>;
