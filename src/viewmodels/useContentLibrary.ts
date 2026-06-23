import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { postRepository } from '../repositories/post.repository';
import type { Post, PostFilters, PostStatus } from '../models/types';

const PAGE_SIZE = 12;

const DEFAULT_FILTERS: PostFilters = {};

export function useContentLibrary() {
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFiltersState] = useState<PostFilters>(DEFAULT_FILTERS);
  const [searchQuery, setSearchQuery] = useState('');

  // Query key includes filters, page and search for automatic refetch on changes
  const queryKey = ['posts', 'library', { filters, page: currentPage, search: searchQuery }];

  const postsQuery = useQuery({
    queryKey,
    queryFn: async () => {
      if (searchQuery) {
        return postRepository.search(searchQuery, filters);
      }
      return postRepository.findAll(filters, { page: currentPage, pageSize: PAGE_SIZE });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PostStatus }) =>
      postRepository.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => postRepository.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });

  const setFilters = useCallback((newFilters: PostFilters) => {
    setFiltersState(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  }, []);

  const setPage = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const searchPosts = useCallback((query: string) => {
    setSearchQuery(query);
    setCurrentPage(1); // Reset to first page on new search
  }, []);

  const updatePostStatus = useCallback(
    async (id: string, status: PostStatus): Promise<void> => {
      await updateStatusMutation.mutateAsync({ id, status });
    },
    [updateStatusMutation]
  );

  const deletePost = useCallback(
    async (id: string): Promise<void> => {
      await deleteMutation.mutateAsync(id);
    },
    [deleteMutation]
  );

  return {
    posts: (postsQuery.data?.data ?? []) as Post[],
    totalPages: postsQuery.data?.totalPages ?? 0,
    currentPage,
    isLoading: postsQuery.isLoading,
    filters,
    setFilters,
    setPage,
    searchPosts,
    updatePostStatus,
    deletePost,
    error: (postsQuery.error ?? updateStatusMutation.error ?? deleteMutation.error) as Error | null,
  };
}
