import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { usePostVersions } from '../../../src/viewmodels/usePostVersions';
import type { PostVersion } from '../../../src/models/types';

// Mock do repositório
vi.mock('../../../src/repositories/post.repository', () => ({
  postRepository: {
    getVersionHistory: vi.fn(),
  },
}));

import { postRepository } from '../../../src/repositories/post.repository';

const mockGetVersionHistory = postRepository.getVersionHistory as ReturnType<typeof vi.fn>;

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

const mockVersions: PostVersion[] = [
  {
    id: 'v1',
    postId: 'post-1',
    title: 'Versão 1',
    caption: 'Legenda v1',
    cta: 'CTA v1',
    hashtags: ['#test'],
    visualSuggestion: 'Visual v1',
    versionNumber: 1,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'v3',
    postId: 'post-1',
    title: 'Versão 3',
    caption: 'Legenda v3',
    cta: 'CTA v3',
    hashtags: ['#test3'],
    visualSuggestion: 'Visual v3',
    versionNumber: 3,
    createdAt: '2024-01-03T00:00:00Z',
  },
  {
    id: 'v2',
    postId: 'post-1',
    title: 'Versão 2',
    caption: 'Legenda v2',
    cta: 'CTA v2',
    hashtags: ['#test2'],
    visualSuggestion: 'Visual v2',
    versionNumber: 2,
    createdAt: '2024-01-02T00:00:00Z',
  },
];

describe('usePostVersions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve retornar versões ordenadas por versionNumber decrescente', async () => {
    mockGetVersionHistory.mockResolvedValue(mockVersions);

    const { result } = renderHook(() => usePostVersions('post-1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.versions).toHaveLength(3);
    expect(result.current.versions[0].versionNumber).toBe(3);
    expect(result.current.versions[1].versionNumber).toBe(2);
    expect(result.current.versions[2].versionNumber).toBe(1);
  });

  it('deve chamar getVersionHistory com o postId correto', async () => {
    mockGetVersionHistory.mockResolvedValue([]);

    const { result } = renderHook(() => usePostVersions('post-123'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockGetVersionHistory).toHaveBeenCalledWith('post-123');
  });

  it('deve retornar array vazio quando não há versões', async () => {
    mockGetVersionHistory.mockResolvedValue([]);

    const { result } = renderHook(() => usePostVersions('post-1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.versions).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('deve retornar erro quando a requisição falha', async () => {
    mockGetVersionHistory.mockRejectedValue(
      new Error('Erro ao buscar histórico de versões')
    );

    const { result } = renderHook(() => usePostVersions('post-1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.error?.message).toBe('Erro ao buscar histórico de versões');
    expect(result.current.versions).toEqual([]);
  });

  it('deve iniciar com isLoading true', () => {
    mockGetVersionHistory.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => usePostVersions('post-1'), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.versions).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('não deve buscar dados quando postId está vazio', async () => {
    const { result } = renderHook(() => usePostVersions(''), {
      wrapper: createWrapper(),
    });

    // Com postId vazio, a query fica desabilitada (enabled: false)
    // isLoading deve ser false pois a query nem é disparada (isPending com fetchStatus idle)
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockGetVersionHistory).not.toHaveBeenCalled();
    expect(result.current.versions).toEqual([]);
  });
});
