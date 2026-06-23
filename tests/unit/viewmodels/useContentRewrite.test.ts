import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { Post, GenerationJob, GeneratedPostContent } from '../../../src/models/types';

// Funções persistentes do store mock
const mockEnqueue = vi.fn();
const mockCompleteJob = vi.fn();
const mockFailJob = vi.fn();

// Mock do Zustand store
vi.mock('../../../src/stores/generation-queue.store', () => ({
  useGenerationQueueStore: (selector: (state: Record<string, unknown>) => unknown) => {
    const state = {
      enqueue: mockEnqueue,
      completeJob: mockCompleteJob,
      failJob: mockFailJob,
    };
    return selector(state);
  },
}));

// Mock dos repositórios e serviços
vi.mock('../../../src/repositories/post.repository', () => ({
  postRepository: {
    findById: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('../../../src/repositories/generation-job.repository', () => ({
  generationJobRepository: {
    create: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../../../src/repositories/content-version.repository', () => ({
  contentVersionRepository: {
    create: vi.fn(),
  },
}));

vi.mock('../../../src/services/ai/ai.service', () => ({
  aiService: {
    rewritePost: vi.fn(),
  },
}));

import { postRepository } from '../../../src/repositories/post.repository';
import { generationJobRepository } from '../../../src/repositories/generation-job.repository';
import { contentVersionRepository } from '../../../src/repositories/content-version.repository';
import { aiService } from '../../../src/services/ai/ai.service';
import { useContentRewrite } from '../../../src/viewmodels/useContentRewrite';

const mockFindById = postRepository.findById as ReturnType<typeof vi.fn>;
const mockPostCreate = postRepository.create as ReturnType<typeof vi.fn>;
const mockJobCreate = generationJobRepository.create as ReturnType<typeof vi.fn>;
const mockJobUpdate = generationJobRepository.update as ReturnType<typeof vi.fn>;
const mockVersionCreate = contentVersionRepository.create as ReturnType<typeof vi.fn>;
const mockRewritePost = aiService.rewritePost as ReturnType<typeof vi.fn>;

const mockOriginalPost: Post = {
  id: 'post-123',
  brandId: 'brand-abc',
  userId: 'user-1',
  title: 'Original Title',
  caption: 'Original caption for Instagram',
  cta: 'Follow us!',
  hashtags: ['#test', '#original'],
  visualSuggestion: 'Photo of product',
  platform: 'instagram',
  contentType: 'educativo',
  topic: 'marketing digital',
  status: 'ready',
  currentVersion: 1,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const mockJob: GenerationJob = {
  id: 'job-456',
  userId: 'user-1',
  jobType: 'rewrite',
  status: 'pending',
  payload: { postId: 'post-123', targetPlatform: 'linkedin' },
  resultId: null,
  startedAt: null,
  completedAt: null,
  error: null,
};

const mockGeneratedContent: GeneratedPostContent = {
  title: 'Professional Insights on Marketing',
  caption: 'A detailed professional take on marketing digital strategies...',
  cta: 'Connect with us for more insights',
  hashtags: ['#marketing', '#linkedin', '#professional'],
  visualSuggestion: 'Corporate infographic style',
};

describe('useContentRewrite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve iniciar com isRewriting false e error null', () => {
    const { result } = renderHook(() => useContentRewrite());

    expect(result.current.isRewriting).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('deve rejeitar quando postId é inválido (não UUID)', async () => {
    const { result } = renderHook(() => useContentRewrite());

    let thrownError: Error | undefined;
    await act(async () => {
      try {
        await result.current.rewritePost('invalid-id', 'linkedin');
      } catch (e) {
        thrownError = e as Error;
      }
    });

    expect(thrownError).toBeDefined();
    expect(thrownError!.message).toContain('Validação falhou');
    expect(result.current.error).not.toBeNull();
    expect(result.current.isRewriting).toBe(false);
  });

  it('deve rejeitar quando targetPlatform é inválida', async () => {
    const { result } = renderHook(() => useContentRewrite());

    let thrownError: Error | undefined;
    await act(async () => {
      try {
        await result.current.rewritePost(
          '550e8400-e29b-41d4-a716-446655440000',
          'invalid-platform' as any
        );
      } catch (e) {
        thrownError = e as Error;
      }
    });

    expect(thrownError).toBeDefined();
    expect(thrownError!.message).toContain('Validação falhou');
    expect(result.current.error).not.toBeNull();
    expect(result.current.isRewriting).toBe(false);
  });

  it('deve rejeitar quando a plataforma de destino é igual à de origem (Requirement 4.14)', async () => {
    mockFindById.mockResolvedValue(mockOriginalPost);

    const { result } = renderHook(() => useContentRewrite());

    let thrownError: Error | undefined;
    await act(async () => {
      try {
        await result.current.rewritePost(
          '550e8400-e29b-41d4-a716-446655440000',
          'instagram' // mesma plataforma do post original
        );
      } catch (e) {
        thrownError = e as Error;
      }
    });

    expect(thrownError).toBeDefined();
    expect(thrownError!.message).toBe(
      'A plataforma de destino deve ser diferente da plataforma de origem'
    );
    expect(result.current.error?.message).toBe(
      'A plataforma de destino deve ser diferente da plataforma de origem'
    );
  });

  it('deve rejeitar quando o post original não é encontrado', async () => {
    mockFindById.mockResolvedValue(null);

    const { result } = renderHook(() => useContentRewrite());

    let thrownError: Error | undefined;
    await act(async () => {
      try {
        await result.current.rewritePost(
          '550e8400-e29b-41d4-a716-446655440000',
          'linkedin'
        );
      } catch (e) {
        thrownError = e as Error;
      }
    });

    expect(thrownError).toBeDefined();
    expect(thrownError!.message).toBe('Post original não encontrado');
  });

  it('deve executar fluxo completo de reescrita com sucesso', async () => {
    mockFindById.mockResolvedValue(mockOriginalPost);
    mockJobCreate.mockResolvedValue(mockJob);
    mockRewritePost.mockResolvedValue(mockGeneratedContent);
    mockPostCreate.mockResolvedValue({
      ...mockOriginalPost,
      id: 'new-post-789',
      title: mockGeneratedContent.title,
      caption: mockGeneratedContent.caption,
      platform: 'linkedin',
    });
    mockVersionCreate.mockResolvedValue({});
    mockJobUpdate.mockResolvedValue({});

    const { result } = renderHook(() => useContentRewrite());

    await act(async () => {
      await result.current.rewritePost(
        '550e8400-e29b-41d4-a716-446655440000',
        'linkedin'
      );
    });

    expect(result.current.isRewriting).toBe(false);
    expect(result.current.error).toBeNull();

    // Verifica que o job foi criado com tipo 'rewrite'
    expect(mockJobCreate).toHaveBeenCalledWith({
      jobType: 'rewrite',
      payload: { postId: '550e8400-e29b-41d4-a716-446655440000', targetPlatform: 'linkedin' },
    });

    // Verifica que o enqueue foi chamado
    expect(mockEnqueue).toHaveBeenCalledWith(mockJob);

    // Verifica que o post foi criado com rewrittenFromId
    expect(mockPostCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        brandId: mockOriginalPost.brandId,
        rewrittenFromId: '550e8400-e29b-41d4-a716-446655440000',
        status: 'draft',
      })
    );

    // Verifica que a versão de conteúdo foi criada com action 'rewritten'
    expect(mockVersionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: 'post',
        versionNumber: 1,
        action: 'rewritten',
      })
    );

    // Verifica que o job foi marcado como completo
    expect(mockCompleteJob).toHaveBeenCalledWith('job-456', 'new-post-789');
    expect(mockJobUpdate).toHaveBeenCalledWith(
      'job-456',
      expect.objectContaining({
        status: 'completed',
        resultId: 'new-post-789',
      })
    );
  });

  it('deve marcar job como failed quando a IA falha (Requirement 4.13)', async () => {
    mockFindById.mockResolvedValue(mockOriginalPost);
    mockJobCreate.mockResolvedValue(mockJob);
    mockRewritePost.mockRejectedValue(new Error('Timeout na API Gemini'));
    mockJobUpdate.mockResolvedValue({});

    const { result } = renderHook(() => useContentRewrite());

    let thrownError: Error | undefined;
    await act(async () => {
      try {
        await result.current.rewritePost(
          '550e8400-e29b-41d4-a716-446655440000',
          'linkedin'
        );
      } catch (e) {
        thrownError = e as Error;
      }
    });

    expect(thrownError).toBeDefined();
    expect(thrownError!.message).toBe('Timeout na API Gemini');
    expect(result.current.error?.message).toBe('Timeout na API Gemini');
    expect(result.current.isRewriting).toBe(false);

    // Verifica que failJob foi chamado
    expect(mockFailJob).toHaveBeenCalledWith('job-456', 'Timeout na API Gemini');

    // Verifica que o job foi marcado como failed no banco
    expect(mockJobUpdate).toHaveBeenCalledWith(
      'job-456',
      expect.objectContaining({
        status: 'failed',
        error: 'Timeout na API Gemini',
      })
    );
  });
});
