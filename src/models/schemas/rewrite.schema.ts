import { z } from 'zod';

export const rewritePostSchema = z.object({
  postId: z.string().uuid(),
  targetPlatform: z.enum(['instagram', 'tiktok', 'linkedin', 'facebook', 'twitter', 'threads']),
});

export type RewritePostInput = z.infer<typeof rewritePostSchema>;
