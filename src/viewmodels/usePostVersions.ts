import { useQuery } from '@tanstack/react-query';
import { postRepository } from '../repositories/post.repository';
import type { PostVersion } from '../models/types';

/**
 * Hook que busca o histórico de versões de um Post.
 * Retorna versões ordenadas por versionNumber decrescente.
 *
 * Validates: Requirements 5.5
 */
export function usePostVersions(postId: string) {
  const query = useQuery<PostVersion[], Error>({
    queryKey: ['postVersions', postId],
    queryFn: () => postRepository.getVersionHistory(postId),
    enabled: !!postId,
  });

  const versions = query.data
    ? [...query.data].sort((a, b) => b.versionNumber - a.versionNumber)
    : [];

  return {
    versions,
    isLoading: query.isLoading,
    error: query.error ?? null,
  };
}
