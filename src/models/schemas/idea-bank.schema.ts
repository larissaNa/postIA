import { z } from 'zod';

export const generateIdeaBankSchema = z.object({
  brandId: z.string().uuid(),
  periodDays: z.union([z.literal(7), z.literal(15), z.literal(30)]),
  quantity: z.number().int().min(10).max(50),
});

export type GenerateIdeaBankInput = z.infer<typeof generateIdeaBankSchema>;
