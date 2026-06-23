import { describe, expect, vi, beforeEach } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';

/**
 * Property 15: Template de prompt é selecionado pelo tipo de conteúdo
 *
 * Para qualquer tipo de conteúdo válido (educativo, venda, storytelling, autoridade, engajamento),
 * o AI_Service SHALL buscar e utilizar o PromptTemplate cujo campo contentType corresponde ao
 * tipo selecionado.
 *
 * **Validates: Requirements 10.2**
 */

// Mock supabase before importing anything that uses it
const mockSingle = vi.fn();
const mockEq = vi.fn(() => ({ single: mockSingle }));
const mockEq2 = vi.fn(() => ({ eq: mockEq }));
const mockSelect = vi.fn(() => ({ eq: mockEq2 }));
const mockFrom = vi.fn(() => ({ select: mockSelect }));

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

// Mock sentry to avoid side effects
vi.mock('../../src/lib/sentry', () => ({
  captureError: vi.fn(),
}));

// Mock import.meta.env
vi.stubEnv('VITE_GEMINI_API_KEY', 'test-api-key');

// Mock fetch for Gemini API
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

import { AIService } from '../../src/services/ai/ai.service';
import type { ContentType } from '../../src/models/types';

const VALID_CONTENT_TYPES: ContentType[] = [
  'educativo',
  'venda',
  'storytelling',
  'autoridade',
  'engajamento',
];

describe('Property 15: Template de prompt é selecionado pelo tipo de conteúdo', () => {
  let aiService: AIService;

  const contentTypeArb = fc.constantFrom(...VALID_CONTENT_TYPES);
  const templateTextArb = fc.string({ minLength: 10, maxLength: 500, unit: 'grapheme-ascii' });
  const brandNameArb = fc.string({ minLength: 2, maxLength: 100, unit: 'grapheme-ascii' });
  const nicheArb = fc.string({ minLength: 2, maxLength: 150, unit: 'grapheme-ascii' });
  const audienceArb = fc.string({ minLength: 10, maxLength: 200, unit: 'grapheme-ascii' });
  const toneArb = fc.string({ minLength: 2, maxLength: 100, unit: 'grapheme-ascii' });
  const goalsArb = fc.string({ minLength: 10, maxLength: 200, unit: 'grapheme-ascii' });
  const topicArb = fc.string({ minLength: 1, maxLength: 100, unit: 'grapheme-ascii' });

  beforeEach(() => {
    aiService = new AIService();
    vi.clearAllMocks();
    vi.stubEnv('VITE_GEMINI_API_KEY', 'test-api-key');
  });

  test.prop([contentTypeArb, templateTextArb])(
    'SHALL buscar o template correspondente ao tipo de conteúdo selecionado',
    async (contentType, templateText) => {
      // Track which content_type was queried
      let queriedContentType: string | undefined;

      // Setup mock chain to capture the content_type filter
      const localMockSingle = vi.fn().mockResolvedValue({
        data: { template_text: templateText },
        error: null,
      });
      const localMockEqIsActive = vi.fn(() => ({ single: localMockSingle }));
      const localMockEqContentType = vi.fn((field: string, value: string) => {
        if (field === 'content_type') {
          queriedContentType = value;
        }
        return { eq: localMockEqIsActive };
      });
      const localMockSelect = vi.fn(() => ({ eq: localMockEqContentType }));

      // Mock for brand fetch (first .from call)
      const brandMockSingle = vi.fn().mockResolvedValue({
        data: {
          id: 'brand-id-123',
          user_id: 'user-id-123',
          name: 'Test Brand',
          niche: 'Tech',
          target_audience: 'Developers',
          tone_of_voice: 'Profissional',
          marketing_goals: 'Aumentar engajamento',
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
        error: null,
      });
      const brandMockEq = vi.fn(() => ({ single: brandMockSingle }));
      const brandMockSelect = vi.fn(() => ({ eq: brandMockEq }));

      // Route .from() calls to the appropriate mock based on table name
      mockFrom.mockImplementation((table: string) => {
        if (table === 'brands') {
          return { select: brandMockSelect };
        }
        if (table === 'prompt_templates') {
          return { select: localMockSelect };
        }
        return { select: mockSelect };
      });

      // Mock Gemini API response
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      title: 'Test Title',
                      caption: 'Test Caption',
                      cta: 'Test CTA',
                      hashtags: ['#test1', '#test2', '#test3', '#test4', '#test5'],
                      visualSuggestion: 'A test image',
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });

      await aiService.generatePost({
        brandId: 'brand-id-123',
        platform: 'instagram',
        contentType,
        topic: 'Test topic',
      });

      // Verify the template was fetched with the correct content type
      expect(queriedContentType).toBe(contentType);
    }
  );

  test.prop([contentTypeArb, templateTextArb, brandNameArb, nicheArb, audienceArb, toneArb, goalsArb, topicArb])(
    'SHALL utilizar o texto do template no prompt enviado à Gemini API',
    async (contentType, templateText, brandName, niche, audience, tone, goals, topic) => {
      // Setup prompt_templates mock
      const localMockSingle = vi.fn().mockResolvedValue({
        data: { template_text: templateText },
        error: null,
      });
      const localMockEqIsActive = vi.fn(() => ({ single: localMockSingle }));
      const localMockEqContentType = vi.fn(() => ({ eq: localMockEqIsActive }));
      const localMockSelect = vi.fn(() => ({ eq: localMockEqContentType }));

      // Setup brand mock
      const brandMockSingle = vi.fn().mockResolvedValue({
        data: {
          id: 'brand-id-123',
          user_id: 'user-id-123',
          name: brandName,
          niche: niche,
          target_audience: audience,
          tone_of_voice: tone,
          marketing_goals: goals,
          created_at: '2024-01-01',
          updated_at: '2024-01-01',
        },
        error: null,
      });
      const brandMockEq = vi.fn(() => ({ single: brandMockSingle }));
      const brandMockSelect = vi.fn(() => ({ eq: brandMockEq }));

      mockFrom.mockImplementation((table: string) => {
        if (table === 'brands') {
          return { select: brandMockSelect };
        }
        if (table === 'prompt_templates') {
          return { select: localMockSelect };
        }
        return { select: mockSelect };
      });

      // Capture the prompt sent to Gemini
      let capturedPrompt = '';
      mockFetch.mockImplementation(async (_url: string, options: RequestInit) => {
        const body = JSON.parse(options.body as string);
        capturedPrompt = body.contents[0].parts[0].text;
        return {
          ok: true,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        title: 'Test Title',
                        caption: 'Test Caption',
                        cta: 'Test CTA',
                        hashtags: ['#test1', '#test2', '#test3', '#test4', '#test5'],
                        visualSuggestion: 'A test image',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
        };
      });

      await aiService.generatePost({
        brandId: 'brand-id-123',
        platform: 'instagram',
        contentType,
        topic,
      });

      // Verify the template text is included in the prompt sent to Gemini
      expect(capturedPrompt).toContain(templateText);
    }
  );
});
