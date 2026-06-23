import { useState, useCallback } from 'react';
import { generateStorySchema } from '../models/schemas/story.schema';
import { aiService } from '../services/ai/ai.service';
import { storyRepository } from '../repositories/story.repository';
import { contentVersionRepository } from '../repositories/content-version.repository';
import { generationJobRepository } from '../repositories/generation-job.repository';
import { useGenerationQueueStore } from '../stores/generation-queue.store';
import type { GenerateStoryParams } from '../models/types';

/**
 * ViewModel hook para geração de sequências de stories interativos.
 *
 * - Valida parâmetros via generateStorySchema (Zod)
 * - Cria um Generation_Job na fila com jobType 'stories'
 * - Gera stories via AI_Service
 * - Salva resultado no storyRepository
 * - Cria content_version com action 'generated'
 *
 * Validates: Requirements 2.1, 2.7, 2.10, 2.11, 2.13
 */
export function useStoryGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const enqueue = useGenerationQueueStore((state) => state.enqueue);
  const completeJob = useGenerationQueueStore((state) => state.completeJob);
  const failJob = useGenerationQueueStore((state) => state.failJob);

  /**
   * Gera uma sequência de stories interativos via IA.
   *
   * 1. Valida parâmetros com generateStorySchema
   * 2. Cria generation_job (status: pending)
   * 3. Enfileira job na fila de geração
   * 4. Gera conteúdo via AI_Service
   * 5. Salva story_sequence no repositório
   * 6. Cria content_version com action 'generated'
   * 7. Completa o job na fila
   */
  const generateStories = useCallback(async (params: GenerateStoryParams): Promise<void> => {
    setIsGenerating(true);
    setError(null);

    // 1. Validação via schema
    const validation = generateStorySchema.safeParse(params);
    if (!validation.success) {
      const validationError = new Error(
        `Validação falhou: ${validation.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')}`
      );
      setError(validationError);
      setIsGenerating(false);
      throw validationError;
    }

    let job;

    try {
      // 2. Criar generation_job no banco
      job = await generationJobRepository.create({
        jobType: 'stories',
        payload: params as unknown as Record<string, unknown>,
      });

      // 3. Enfileirar na queue store
      enqueue(job);

      // 4. Gerar conteúdo via AI_Service
      const generatedContent = await aiService.generateStorySequence(params);

      // 5. Salvar story_sequence no repositório
      const storySequence = await storyRepository.create({
        brandId: params.brandId,
        theme: params.theme,
        storyCount: params.storyCount,
        stories: generatedContent.stories,
      });

      // 6. Criar content_version com action 'generated'
      await contentVersionRepository.create({
        contentType: 'story',
        contentId: storySequence.id,
        versionNumber: 1,
        data: generatedContent as unknown as Record<string, unknown>,
        action: 'generated',
      });

      // 7. Completar job na fila e atualizar no DB
      completeJob(job.id, storySequence.id);

      await generationJobRepository.update(job.id, {
        status: 'completed',
        resultId: storySequence.id,
        completedAt: new Date().toISOString(),
      });
    } catch (err) {
      const errorInstance = err instanceof Error ? err : new Error(String(err));
      setError(errorInstance);

      // Falhar job na fila se ele foi criado
      if (job) {
        failJob(job.id, errorInstance.message);

        await generationJobRepository.update(job.id, {
          status: 'failed',
          completedAt: new Date().toISOString(),
          error: errorInstance.message.substring(0, 2000),
        }).catch(() => {
          // Silenciar erro ao atualizar job falho para não sobrescrever o erro original
        });
      }

      throw errorInstance;
    } finally {
      setIsGenerating(false);
    }
  }, [enqueue, completeJob, failJob]);

  return {
    isGenerating,
    generateStories,
    error,
  };
}
