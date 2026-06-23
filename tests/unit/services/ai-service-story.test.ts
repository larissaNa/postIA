import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { GeneratedStoryContent } from '../../../src/models/types';

// Mock supabase
vi.mock('../../../src/lib/supabase', () => ({
  supabase: {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn(),
  },
}));

// Mock sentry
vi.mock('../../../src/lib/sentry', () => ({
  captureError: vi.fn(),
}));

// Mock import.meta.env
vi.stubEnv('VITE_GEMINI_API_KEY', 'test-api-key');

describe('AIService.generateStorySequence', () => {
  let AIService: typeof import('../../../src/services/ai/ai.service').AIService;
  let supabase: typeof import('../../../src/lib/supabase').supabase;

  beforeEach(async () => {
    vi.clearAllMocks();

    const supabaseModule = await import('../../../src/lib/supabase');
    supabase = supabaseModule.supabase;

    const aiModule = await import('../../../src/services/ai/ai.service');
    AIService = aiModule.AIService;
  });

  function createMockBrandResponse() {
    return {
      data: {
        id: 'brand-123',
        user_id: 'user-123',
        name: 'TestBrand',
        niche: 'Tech',
        target_audience: 'Developers',
        tone_of_voice: 'Casual',
        marketing_goals: 'Growth',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      },
      error: null,
    };
  }

  function createValidStoryResponse(storyCount: number): GeneratedStoryContent {
    const stories = [];
    for (let i = 1; i <= storyCount; i++) {
      if (i === 1) {
        stories.push({
          position: i,
          text: 'Story text for poll interaction',
          interaction: {
            type: 'poll' as const,
            question: 'What do you prefer?',
            options: ['Option A', 'Option B'] as [string, string],
          },
        });
      } else if (i === 2) {
        stories.push({
          position: i,
          text: 'Story text for question interaction',
          interaction: {
            type: 'question' as const,
            question: 'What is your biggest challenge?',
          },
        });
      } else if (i === 3) {
        stories.push({
          position: i,
          text: 'Story text for CTA interaction',
          interaction: {
            type: 'cta' as const,
            text: 'Check out our new product!',
            buttonLabel: 'Learn More',
          },
        });
      } else {
        stories.push({
          position: i,
          text: `Additional story ${i}`,
          interaction: {
            type: 'poll' as const,
            question: `Question for story ${i}?`,
            options: ['Yes', 'No'] as [string, string],
          },
        });
      }
    }
    return { stories };
  }

  function mockFetchResponses(storyCount: number) {
    const brandResponse = createMockBrandResponse();
    const brandKnowledgeResponse = { data: null, error: { code: 'PGRST116' } };

    let callCount = 0;
    const fromMock = vi.fn().mockImplementation((table: string) => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockImplementation(() => {
          if (table === 'brands') return Promise.resolve(brandResponse);
          if (table === 'brand_knowledge') return Promise.resolve(brandKnowledgeResponse);
          return Promise.resolve({ data: null, error: null });
        }),
      };
      return chain;
    });

    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    // Mock global fetch for Gemini API
    const validContent = createValidStoryResponse(storyCount);
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(validContent) }],
              },
            },
          ],
        }),
    });
  }

  it('deve gerar sequência de stories com parâmetros válidos', async () => {
    mockFetchResponses(4);
    const service = new AIService();

    const result = await service.generateStorySequence({
      brandId: 'brand-123',
      theme: 'Produtividade no trabalho remoto',
      storyCount: 4,
    });

    expect(result.stories).toHaveLength(4);
    expect(result.stories[0].interaction.type).toBe('poll');
    expect(result.stories[1].interaction.type).toBe('question');
    expect(result.stories[2].interaction.type).toBe('cta');
  });

  it('deve validar que todos os stories têm posição sequencial', async () => {
    mockFetchResponses(5);
    const service = new AIService();

    const result = await service.generateStorySequence({
      brandId: 'brand-123',
      theme: 'Marketing Digital',
      storyCount: 5,
    });

    for (let i = 0; i < result.stories.length; i++) {
      expect(result.stories[i].position).toBe(i + 1);
    }
  });

  it('deve rejeitar quando a resposta não contém pelo menos 1 poll, 1 question e 1 cta', async () => {
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    // Response with only polls (no question, no cta)
    const invalidContent = {
      stories: [
        { position: 1, text: 'Story 1', interaction: { type: 'poll', question: 'Q1?', options: ['A', 'B'] } },
        { position: 2, text: 'Story 2', interaction: { type: 'poll', question: 'Q2?', options: ['C', 'D'] } },
        { position: 3, text: 'Story 3', interaction: { type: 'poll', question: 'Q3?', options: ['E', 'F'] } },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [{ content: { parts: [{ text: JSON.stringify(invalidContent) }] } }],
        }),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 3,
      })
    ).rejects.toThrow('a sequência deve conter pelo menos 1 enquete, 1 pergunta e 1 CTA');
  });

  it('deve rejeitar quando o número de stories retornados difere do solicitado', async () => {
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    // Return 3 stories but request 5
    const validContent = createValidStoryResponse(3);
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [{ content: { parts: [{ text: JSON.stringify(validContent) }] } }],
        }),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 5,
      })
    ).rejects.toThrow('esperados 5 stories, recebidos 3');
  });

  it('deve rejeitar quando texto de um story excede 280 caracteres', async () => {
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    const invalidContent = {
      stories: [
        { position: 1, text: 'A'.repeat(281), interaction: { type: 'poll', question: 'Q?', options: ['A', 'B'] } },
        { position: 2, text: 'Story 2', interaction: { type: 'question', question: 'Q?' } },
        { position: 3, text: 'Story 3', interaction: { type: 'cta', text: 'CTA', buttonLabel: 'Click' } },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [{ content: { parts: [{ text: JSON.stringify(invalidContent) }] } }],
        }),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 3,
      })
    ).rejects.toThrow('texto ausente ou excede 280 caracteres');
  });

  it('deve rejeitar quando enquete não tem exatamente 2 opções', async () => {
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    const invalidContent = {
      stories: [
        { position: 1, text: 'Story 1', interaction: { type: 'poll', question: 'Q?', options: ['A'] } },
        { position: 2, text: 'Story 2', interaction: { type: 'question', question: 'Q?' } },
        { position: 3, text: 'Story 3', interaction: { type: 'cta', text: 'CTA', buttonLabel: 'Click' } },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [{ content: { parts: [{ text: JSON.stringify(invalidContent) }] } }],
        }),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 3,
      })
    ).rejects.toThrow('enquete deve ter exatamente 2 opções');
  });

  it('deve rejeitar quando opção de enquete excede 25 caracteres', async () => {
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    const invalidContent = {
      stories: [
        { position: 1, text: 'Story 1', interaction: { type: 'poll', question: 'Q?', options: ['A'.repeat(26), 'B'] } },
        { position: 2, text: 'Story 2', interaction: { type: 'question', question: 'Q?' } },
        { position: 3, text: 'Story 3', interaction: { type: 'cta', text: 'CTA', buttonLabel: 'Click' } },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [{ content: { parts: [{ text: JSON.stringify(invalidContent) }] } }],
        }),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 3,
      })
    ).rejects.toThrow('opção de enquete ausente ou excede 25 caracteres');
  });

  it('deve rejeitar quando buttonLabel do CTA excede 30 caracteres', async () => {
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    const invalidContent = {
      stories: [
        { position: 1, text: 'Story 1', interaction: { type: 'poll', question: 'Q?', options: ['A', 'B'] } },
        { position: 2, text: 'Story 2', interaction: { type: 'question', question: 'Q?' } },
        { position: 3, text: 'Story 3', interaction: { type: 'cta', text: 'CTA text', buttonLabel: 'B'.repeat(31) } },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          candidates: [{ content: { parts: [{ text: JSON.stringify(invalidContent) }] } }],
        }),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 3,
      })
    ).rejects.toThrow('rótulo do botão ausente ou excede 30 caracteres');
  });

  it('deve capturar erro no Sentry quando a geração falha', async () => {
    const { captureError } = await import('../../../src/lib/sentry');
    const brandResponse = createMockBrandResponse();
    const fromMock = vi.fn().mockImplementation((table: string) => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        if (table === 'brands') return Promise.resolve(brandResponse);
        return Promise.resolve({ data: null, error: { code: 'PGRST116' } });
      }),
    }));
    (supabase as unknown as { from: typeof fromMock }).from = fromMock;

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.resolve('Internal Server Error'),
    });

    const service = new AIService();

    await expect(
      service.generateStorySequence({
        brandId: 'brand-123',
        theme: 'Tema',
        storyCount: 3,
      })
    ).rejects.toThrow();

    expect(captureError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        operationType: 'ai.generateStorySequence',
        brandId: 'brand-123',
      })
    );
  });

  it('deve suportar storyCount mínimo de 3', async () => {
    mockFetchResponses(3);
    const service = new AIService();

    const result = await service.generateStorySequence({
      brandId: 'brand-123',
      theme: 'Tema mínimo',
      storyCount: 3,
    });

    expect(result.stories).toHaveLength(3);
  });

  it('deve suportar storyCount máximo de 8', async () => {
    mockFetchResponses(8);
    const service = new AIService();

    const result = await service.generateStorySequence({
      brandId: 'brand-123',
      theme: 'Tema máximo',
      storyCount: 8,
    });

    expect(result.stories).toHaveLength(8);
  });
});
