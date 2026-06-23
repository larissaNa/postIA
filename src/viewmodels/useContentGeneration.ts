import { useState, useCallback } from 'react';
import { aiService } from '../services/ai/ai.service';
import { postRepository } from '../repositories/post.repository';
import type { Post, GeneratePostParams } from '../models/types';

/**
 * ViewModel hook para geração de conteúdo com IA.
 *
 * - generatePost: gera um post via AI_Service e salva no repositório com status 'draft'
 * - regeneratePost: salva a versão atual como PostVersion antes de regenerar com os mesmos parâmetros
 * - Gerencia estados de loading (isGenerating) e erro
 *
 * Validates: Requirements 4.1, 5.1, 5.4, 5.9, 5.10
 */
export function useContentGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Gera um novo post via IA e salva no banco de dados com status 'draft'.
   */
  const generatePost = useCallback(async (params: GeneratePostParams): Promise<Post> => {
    setIsGenerating(true);
    setError(null);

    try {
      const generatedContent = await aiService.generatePost(params);

      const post = await postRepository.create({
        brandId: params.brandId,
        title: generatedContent.title,
        caption: generatedContent.caption,
        cta: generatedContent.cta,
        hashtags: generatedContent.hashtags,
        visualSuggestion: generatedContent.visualSuggestion,
        platform: params.platform,
        contentType: params.contentType,
        topic: params.topic,
        status: 'draft',
      });

      return post;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  /**
   * Regenera um post existente:
   * 1. Busca o post atual
   * 2. Salva a versão atual como PostVersion (preserva histórico)
   * 3. Gera novo conteúdo com os mesmos parâmetros
   * 4. Atualiza o post com o novo conteúdo
   */
  const regeneratePost = useCallback(async (postId: string): Promise<Post> => {
    setIsGenerating(true);
    setError(null);

    try {
      // 1. Busca o post atual
      const currentPost = await postRepository.findById(postId);
      if (!currentPost) {
        throw new Error(`Post não encontrado: ${postId}`);
      }

      // 2. Salva versão anterior como PostVersion
      await postRepository.createVersion(postId, {
        title: currentPost.title,
        caption: currentPost.caption,
        cta: currentPost.cta,
        hashtags: currentPost.hashtags,
        visualSuggestion: currentPost.visualSuggestion,
        versionNumber: currentPost.currentVersion,
      });

      // 3. Gera novo conteúdo com mesmos parâmetros
      const generatedContent = await aiService.generatePost({
        brandId: currentPost.brandId,
        platform: currentPost.platform,
        contentType: currentPost.contentType,
        topic: currentPost.topic,
      });

      // 4. Atualiza o post com o novo conteúdo
      const updatedPost = await postRepository.update(postId, {
        title: generatedContent.title,
        caption: generatedContent.caption,
        cta: generatedContent.cta,
        hashtags: generatedContent.hashtags,
        visualSuggestion: generatedContent.visualSuggestion,
      });

      return updatedPost;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  return {
    isGenerating,
    generatePost,
    regeneratePost,
    error,
  };
}
