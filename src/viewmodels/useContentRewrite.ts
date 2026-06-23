import { useState, useCallback } from 'react';
import { rewritePostSchema } from '../models/schemas/rewrite.schema';
import { generationJobRepository } from '../repositories/generation-job.repository';
import { postRepository } from '../repositories/post.repository';
import { contentVersionRepository } from '../repositories/content-version.repository';
import { aiService } from '../services/ai/ai.service';
import { useGenerationQueueStore } from '../stores/generation-queue.store';
import type { PlatformV2 } from '../models/types';

/**
 * ViewModel hook para reescrita de conteúdo entre plataformas.
 *
 * - Valida parâmetros com rewritePostSchema antes de submeter
 * - Impede reescrita para a mesma plataforma de origem (Requirement 4.14)
 * - Cria um GenerationJob via generationJobRepository.create com jobType 'rewrite'
 * - Enfileira o job na generation queue store
 * - Ao concluir a reescrita: salva como novo post via postRepository.create
 *   com rewritten_from_id referenciando o post original (Requirement 4.10)
 * - Cria content_version via contentVersionRepository.create (action: 'rewritten')
 * - Gerencia estados de loading (isRewriting) e erro
 *
 * Validates: Requirements 4.1, 4.10, 4.11, 4.13, 4.14, 4.15
 */
export function useContentRewrite() {
  const [isRewriting, setIsRewriting] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const enqueue = useGenerationQueueStore((state) => state.enqueue);
  const completeJob = useGenerationQueueStore((state) => state.completeJob);
  const failJob = useGenerationQueueStore((state) => state.failJob);

  /**
   * Reescreve um post existente para uma plataforma diferente:
   * 1. Valida parâmetros com o schema Zod
   * 2. Busca o post original para verificar plataforma de origem
   * 3. Impede reescrita para a mesma plataforma
   * 4. Cria um GenerationJob (status: pending) no banco
   * 5. Enfileira o job na fila de geração (Zustand store)
   * 6. Chama o AI_Service para reescrever o conteúdo
   * 7. Salva como novo post com rewritten_from_id
   * 8. Cria um registro de content_version (action: rewritten, version 1)
   * 9. Marca o job como completed com o resultId do novo post
   */
  const rewritePost = useCallback(async (postId: string, targetPlatform: PlatformV2): Promise<void> => {
    setIsRewriting(true);
    setError(null);

    // 1. Validação via schema
    const validation = rewritePostSchema.safeParse({ postId, targetPlatform });
    if (!validation.success) {
      const validationError = new Error(
        `Validação falhou: ${validation.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`
      );
      setError(validationError);
      setIsRewriting(false);
      throw validationError;
    }

    let job;

    try {
      // 2. Buscar post original para verificar plataforma de origem
      const originalPost = await postRepository.findById(postId);
      if (!originalPost) {
        throw new Error('Post original não encontrado');
      }

      // 3. Impedir reescrita para a mesma plataforma (Requirement 4.14)
      if (originalPost.platform === targetPlatform) {
        throw new Error(
          'A plataforma de destino deve ser diferente da plataforma de origem'
        );
      }

      // 4. Criar GenerationJob no banco
      job = await generationJobRepository.create({
        jobType: 'rewrite',
        payload: { postId, targetPlatform },
      });

      // 5. Enfileirar na fila de geração
      enqueue(job);

      // 6. Reescrever conteúdo via IA
      const generatedContent = await aiService.rewritePost({ postId, targetPlatform });

      // 7. Salvar como novo post com rewritten_from_id (Requirement 4.10)
      const newPost = await postRepository.create({
        brandId: originalPost.brandId,
        title: generatedContent.title,
        caption: generatedContent.caption,
        cta: generatedContent.cta,
        hashtags: generatedContent.hashtags,
        visualSuggestion: generatedContent.visualSuggestion,
        platform: targetPlatform as typeof originalPost.platform,
        contentType: originalPost.contentType,
        topic: originalPost.topic,
        status: 'draft',
        rewrittenFromId: postId,
      });

      // 8. Criar content_version (versão inicial do novo post reescrito)
      await contentVersionRepository.create({
        contentType: 'post',
        contentId: newPost.id,
        versionNumber: 1,
        data: {
          title: newPost.title,
          caption: newPost.caption,
          cta: newPost.cta,
          hashtags: newPost.hashtags,
          visualSuggestion: newPost.visualSuggestion,
          platform: targetPlatform,
          rewrittenFromId: postId,
        },
        action: 'rewritten',
      });

      // 9. Marcar job como concluído
      completeJob(job.id, newPost.id);

      await generationJobRepository.update(job.id, {
        status: 'completed',
        resultId: newPost.id,
        completedAt: new Date().toISOString(),
      });
    } catch (err) {
      const caughtError = err instanceof Error ? err : new Error(String(err));
      setError(caughtError);

      // Marcar job como falho (se foi criado)
      if (job) {
        failJob(job.id, caughtError.message);

        await generationJobRepository.update(job.id, {
          status: 'failed',
          completedAt: new Date().toISOString(),
          error: caughtError.message.substring(0, 2000),
        }).catch(() => {
          // Silenciar erro ao atualizar job falho para não sobrescrever o erro original
        });
      }

      throw caughtError;
    } finally {
      setIsRewriting(false);
    }
  }, [enqueue, completeJob, failJob]);

  return {
    isRewriting,
    rewritePost,
    error,
  };
}
