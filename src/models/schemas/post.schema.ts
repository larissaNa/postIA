import { z } from 'zod';

export const generatePostSchema = z.object({
  brandId: z.string().uuid(),
  platform: z.enum(['instagram', 'tiktok', 'linkedin', 'facebook', 'twitter']),
  contentType: z.enum(['educativo', 'venda', 'storytelling', 'autoridade', 'engajamento']),
  topic: z.string().min(1).max(500),
});

export const editPostSchema = z.object({
  title: z.string().min(1).max(100),
  caption: z.string().min(1).max(2200),
  cta: z.string().max(150).optional(),
  hashtags: z.array(z.string()).min(5).max(30).optional(),
  visualSuggestion: z.string().max(500).optional(),
});

export type GeneratePostInput = z.infer<typeof generatePostSchema>;
export type EditPostInput = z.infer<typeof editPostSchema>;
