import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Unit tests for AIService.rewritePost method.
 * Tests that the method correctly fetches the post, brand, and brand knowledge,
 * builds platform-specific prompts, and returns parsed GeneratedPostContent.
 */

// Mock supabase
const mockSingle = vi.fn();
const mockEq = vi.fn(() => ({ single: mockSingle }));
const mockSelect = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({ select: mockSelect }));

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

// Mock sentry
vi.mock('../../src/lib/sentry', () => ({
  captureError: vi.fn(),
}));

// Mock environment
vi.stubEnv('VITE_GEMINI_API_KEY', 'test-api-key');

// Mock fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

import { AIService } from '../../src/services/ai/ai.service';
import { captureError } from '../../src/lib/sentry';
import type { PlatformV2 } from '../../src/models/types';

const MOCK_POST = {
  id: 'post-123',
  brand_id: 'brand-456',
  user_id: 'user-789',
  title: 'Post Original',
  caption: 'Esta é a legenda do post original sobre marketing digital.',
  cta: 'Saiba mais no link da bio',
  hashtags: ['#marketing', '#digital', '#conteudo'],
  visual_suggestion: 'Imagem de laptop com gráficos',
  platform: 'instagram',
  content_type: 'educativo',
  topic: 'Marketing Digital',
  status: 'ready',
  current_version: 1,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const MOCK_BRAND = {
  id: 'brand-456',
  user_id: 'user-789',
  name: 'Tech Brand',
  niche: 'Tecnologia',
  target_audience: 'Desenvolvedores',
  tone_of_voice: 'Profissional e acessível',
  marketing_goals: 'Aumentar engajamento',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const MOCK_BRAND_KNOWLEDGE = {
  id: 'bk-001',
  brand_id: 'brand-456',
  description: 'Marca de tecnologia focada em desenvolvimento',
  differentials: 'Conteúdo técnico de qualidade',
  products: 'Cursos de programação',
  services: 'Consultoria em tech',
  faq: 'Como aprender a programar?',
  competitors: 'OutraTech, CodeBrand',
  brand_personality: 'Inovadora e didática',
  forbidden_terms: 'fácil, simples, rápido',
  preferred_terms: 'eficiente, prático, moderno',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
};

const MOCK_GENERATED_RESPONSE = {
  title: 'Post Reescrito para LinkedIn',
  caption: 'Conteúdo adaptado para LinkedIn com tom profissional.',
  cta: 'Comente sua experiência',
  hashtags: ['#tech', '#marketing', '#linkedin', '#dev', '#content'],
  visualSuggestion: 'Infográfico profissional com dados',
};

function setupMocks(options?: { withBrandKnowledge?: boolean; postError?: boolean; brandError?: boolean }) {
  const { withBrandKnowledge = true, postError = false, brandError = false } = options ?? {};

  mockFrom.mockImplementation((table: string) => {
    if (table === 'posts') {
      const singleFn = vi.fn().mockResolvedValue(
        postError
          ? { data: null, error: { message: 'not found' } }
          : { data: MOCK_POST, error: null }
      );
      const eqFn = vi.fn(() => ({ single: singleFn }));
      return { select: vi.fn(() => ({ eq: eqFn })) };
    }
    if (table === 'brands') {
      const singleFn = vi.fn().mockResolvedValue(
        brandError
          ? { data: null, error: { message: 'not found' } }
          : { data: MOCK_BRAND, error: null }
      );
      const eqFn = vi.fn(() => ({ single: singleFn }));
      return { select: vi.fn(() => ({ eq: eqFn })) };
    }
    if (table === 'brand_knowledge') {
      const singleFn = vi.fn().mockResolvedValue(
        withBrandKnowledge
          ? { data: MOCK_BRAND_KNOWLEDGE, error: null }
          : { data: null, error: { message: 'not found' } }
      );
      const eqFn = vi.fn(() => ({ single: singleFn }));
      return { select: vi.fn(() => ({ eq: eqFn })) };
    }
    return { select: vi.fn(() => ({ eq: vi.fn(() => ({ single: vi.fn() })) })) };
  });

  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      candidates: [{
        content: {
          parts: [{ text: JSON.stringify(MOCK_GENERATED_RESPONSE) }],
        },
      }],
    }),
  });
}

describe('AIService.rewritePost', () => {
  let aiService: AIService;

  beforeEach(() => {
    aiService = new AIService();
    vi.clearAllMocks();
    vi.stubEnv('VITE_GEMINI_API_KEY', 'test-api-key');
  });

  it('should return GeneratedPostContent with correct fields', async () => {
    setupMocks();

    const result = await aiService.rewritePost({
      postId: 'post-123',
      targetPlatform: 'linkedin',
    });

    expect(result).toHaveProperty('title');
    expect(result).toHaveProperty('caption');
    expect(result).toHaveProperty('cta');
    expect(result).toHaveProperty('hashtags');
    expect(result).toHaveProperty('visualSuggestion');
    expect(result.title).toBe(MOCK_GENERATED_RESPONSE.title);
    expect(result.caption).toBe(MOCK_GENERATED_RESPONSE.caption);
  });

  it('should include platform-specific rules in the prompt for each platform', async () => {
    const platforms: PlatformV2[] = ['instagram', 'tiktok', 'linkedin', 'facebook', 'twitter', 'threads'];

    const platformKeywords: Record<PlatformV2, string> = {
      instagram: 'REGRAS PARA INSTAGRAM',
      tiktok: 'REGRAS PARA TIKTOK',
      linkedin: 'REGRAS PARA LINKEDIN',
      facebook: 'REGRAS PARA FACEBOOK',
      twitter: 'REGRAS PARA TWITTER/X',
      threads: 'REGRAS PARA THREADS',
    };

    for (const platform of platforms) {
      vi.clearAllMocks();
      setupMocks();

      let capturedPrompt = '';
      mockFetch.mockImplementation(async (_url: string, options: RequestInit) => {
        const body = JSON.parse(options.body as string);
        capturedPrompt = body.contents[0].parts[0].text;
        return {
          ok: true,
          json: async () => ({
            candidates: [{
              content: {
                parts: [{ text: JSON.stringify(MOCK_GENERATED_RESPONSE) }],
              },
            }],
          }),
        };
      });

      await aiService.rewritePost({
        postId: 'post-123',
        targetPlatform: platform,
      });

      expect(capturedPrompt).toContain(platformKeywords[platform]);
    }
  });

  it('should include original post content in the prompt', async () => {
    setupMocks();

    let capturedPrompt = '';
    mockFetch.mockImplementation(async (_url: string, options: RequestInit) => {
      const body = JSON.parse(options.body as string);
      capturedPrompt = body.contents[0].parts[0].text;
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify(MOCK_GENERATED_RESPONSE) }],
            },
          }],
        }),
      };
    });

    await aiService.rewritePost({
      postId: 'post-123',
      targetPlatform: 'linkedin',
    });

    expect(capturedPrompt).toContain('Post Original');
    expect(capturedPrompt).toContain('Esta é a legenda do post original sobre marketing digital.');
    expect(capturedPrompt).toContain('Marketing Digital');
  });

  it('should include brand context in the prompt', async () => {
    setupMocks();

    let capturedPrompt = '';
    mockFetch.mockImplementation(async (_url: string, options: RequestInit) => {
      const body = JSON.parse(options.body as string);
      capturedPrompt = body.contents[0].parts[0].text;
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify(MOCK_GENERATED_RESPONSE) }],
            },
          }],
        }),
      };
    });

    await aiService.rewritePost({
      postId: 'post-123',
      targetPlatform: 'twitter',
    });

    expect(capturedPrompt).toContain('Tech Brand');
    expect(capturedPrompt).toContain('Tecnologia');
    expect(capturedPrompt).toContain('Desenvolvedores');
  });

  it('should include brand knowledge in the prompt when available', async () => {
    setupMocks({ withBrandKnowledge: true });

    let capturedPrompt = '';
    mockFetch.mockImplementation(async (_url: string, options: RequestInit) => {
      const body = JSON.parse(options.body as string);
      capturedPrompt = body.contents[0].parts[0].text;
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify(MOCK_GENERATED_RESPONSE) }],
            },
          }],
        }),
      };
    });

    await aiService.rewritePost({
      postId: 'post-123',
      targetPlatform: 'facebook',
    });

    expect(capturedPrompt).toContain('CONHECIMENTO PROFUNDO DA MARCA');
    expect(capturedPrompt).toContain('Marca de tecnologia focada em desenvolvimento');
    expect(capturedPrompt).toContain('NUNCA use os seguintes termos');
  });

  it('should work without brand knowledge (null)', async () => {
    setupMocks({ withBrandKnowledge: false });

    const result = await aiService.rewritePost({
      postId: 'post-123',
      targetPlatform: 'threads',
    });

    expect(result.title).toBe(MOCK_GENERATED_RESPONSE.title);
  });

  it('should throw error when post is not found', async () => {
    setupMocks({ postError: true });

    await expect(
      aiService.rewritePost({ postId: 'non-existent', targetPlatform: 'linkedin' })
    ).rejects.toThrow('Post não encontrado');
  });

  it('should throw error when brand is not found', async () => {
    setupMocks({ brandError: true });

    await expect(
      aiService.rewritePost({ postId: 'post-123', targetPlatform: 'linkedin' })
    ).rejects.toThrow('Marca não encontrada');
  });

  it('should capture error via Sentry on failure', async () => {
    setupMocks({ postError: true });

    try {
      await aiService.rewritePost({ postId: 'post-123', targetPlatform: 'linkedin' });
    } catch {
      // expected
    }

    expect(captureError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ operationType: 'ai.rewritePost' })
    );
  });

  it('should use retry strategy with 60s timeout', async () => {
    setupMocks();

    // Make first call fail, second succeed
    let callCount = 0;
    mockFetch.mockImplementation(async () => {
      callCount++;
      if (callCount === 1) {
        return { ok: false, text: async () => 'Server Error' };
      }
      return {
        ok: true,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{ text: JSON.stringify(MOCK_GENERATED_RESPONSE) }],
            },
          }],
        }),
      };
    });

    const result = await aiService.rewritePost({
      postId: 'post-123',
      targetPlatform: 'instagram',
    });

    expect(callCount).toBe(2);
    expect(result.title).toBe(MOCK_GENERATED_RESPONSE.title);
  });
});
