import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import { useContentLibrary } from './useContentLibrary';
import type { PaginatedResult, Post } from '../models/types';

// Mock the postRepository
vi.mock('../repositories/post.repository', () => ({
  postRepository: {
    findAll: vi.fn(),
    search: vi.fn(),
    updateStatus: vi.fn(),
    delete: vi.fn(),
  },
}));

import { postRepository } from '../repositories/post.repository';

const mockPost: Post = {
  id: '1',
  brandId: 'brand-1',
  userId: 'user-1',
  title: 'Test Post',
  caption: 'Test caption',
  cta: 'Click here',
  hashtags: ['#test', '#vitest', '#react', '#hook', '#tanstack'],
  visualSuggestion: 'A nice image',
  platform: 'instagram',
  contentType: 'educativo',
  topic: 'Testing',
  status: 'draft',
  currentVersion: 1,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

const mockPaginatedResult: PaginatedResult<Post> = {
  data: [mockPost],
  total: 1,
  page: 1,
  pageSize: 12,
  totalPages: 1,
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useContentLibrary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postRepository.findAll).mockResolvedValue(mockPaginatedResult);
    vi.mocked(postRepository.search).mockResolvedValue(mockPaginatedResult);
    vi.mocked(postRepository.updateStatus).mockResolvedValue(mockPost);
    vi.mocked(postRepository.delete).mockResolvedValue(undefined);
  });

  it('should fetch posts on mount', async () => {
    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.posts).toEqual([mockPost]);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.currentPage).toBe(1);
    expect(postRepository.findAll).toHaveBeenCalledWith({}, { page: 1, pageSize: 12 });
  });

  it('should update filters and reset page to 1', async () => {
    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.setFilters({ brandId: 'brand-1', status: 'ready' });
    });

    expect(result.current.filters).toEqual({ brandId: 'brand-1', status: 'ready' });
    expect(result.current.currentPage).toBe(1);
  });

  it('should change page', async () => {
    vi.mocked(postRepository.findAll).mockResolvedValue({
      ...mockPaginatedResult,
      totalPages: 3,
      total: 30,
    });

    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.setPage(2);
    });

    expect(result.current.currentPage).toBe(2);

    await waitFor(() => {
      expect(postRepository.findAll).toHaveBeenCalledWith({}, { page: 2, pageSize: 12 });
    });
  });

  it('should search posts using repository.search', async () => {
    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.searchPosts('test query');
    });

    await waitFor(() => {
      expect(postRepository.search).toHaveBeenCalledWith('test query', {});
    });

    expect(result.current.currentPage).toBe(1);
  });

  it('should call updateStatus mutation', async () => {
    const updatedPost = { ...mockPost, status: 'ready' as const };
    vi.mocked(postRepository.updateStatus).mockResolvedValue(updatedPost);

    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.updatePostStatus('1', 'ready');
    });

    expect(postRepository.updateStatus).toHaveBeenCalledWith('1', 'ready');
  });

  it('should call delete mutation', async () => {
    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    await act(async () => {
      await result.current.deletePost('1');
    });

    expect(postRepository.delete).toHaveBeenCalledWith('1');
  });

  it('should return error when query fails', async () => {
    vi.mocked(postRepository.findAll).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Network error');
  });

  it('should reset page when search changes', async () => {
    const { result } = renderHook(() => useContentLibrary(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    act(() => {
      result.current.setPage(3);
    });

    expect(result.current.currentPage).toBe(3);

    act(() => {
      result.current.searchPosts('new search');
    });

    expect(result.current.currentPage).toBe(1);
  });
});
