import { useState, useCallback } from 'react';
import { generateCarouselSchema } from '../models/schemas/carousel.schema';
import { generationJobRepository } from '../repositories/generation-job.repository';
import { carouselRepository } from '../repositories/carousel.repository';
import { contentVersionRepository } from '../repositories/content-version.repository';
import { aiService } from '../services/ai/ai.service';
import { useGenerationQueueStore } from '../stores/generation-queue.store';
import type { GenerateCarouselParams } from '../models/types';

/**
 * ViewModel hook para geração de carrosséis com IA.
 *
 * - Valida parâmetros com generateCarouselSchema antes de submeter
 * - Cria um GenerationJob via generationJobRepository.create com jobType 'carousel'
 * - Enfileira o job na generation queue store
 * - Ao concluir a geração: salva o carrossel via carouselRepository.create,
 *   cria content_version via contentVersionRepository.create
 * - Gerencia estados de loading (isGenerating) e erro
 *
 * Validates: Requirements 1.1, 1.2, 1.5, 1.6, 1.7, 1.8
 */
export function useCarouselGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const enqueue = useGenerationQueueStore((state) => state.enqueue);
  const completeJob = useGenerationQueueStore((state) => state.completeJob);
  const failJob = useGenerationQueueStore((state) => state.failJob);

  /**
   * Gera um carrossel completo via IA:
   * 1. Valida parâmetros com o schema Zod
   * 2. Cria um GenerationJob (status: pending) no banco
   * 3. Enfileira o job na fila de geração (Zustand store)
   * 4. Chama o AI_Service para gerar o carrossel
   * 5. Salva o carrossel no banco
   * 6. Cria um registro de content_version (action: generated, version 1)
   * 7. Marca o job como completed com o resultId do carrossel
   */
  const generateCarousel = useCallback(async (params: GenerateCarouselParams): Promise<void> => {
    setIsGenerating(true);
    setError(null);

    // 1. Validação via schema
    const validation = generateCarouselSchema.safeParse(params);
    if (!validation.success) {
      const validationError = new Error(
        `Validação falhou: ${validation.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`
      );
      setError(validationError);
      setIsGenerating(false);
      throw validationError;
    }

    let job;

    try {
      // 2. Criar GenerationJob no banco
      job = await generationJobRepository.create({
        jobType: 'carousel',
        payload: { brandId: params.brandId, theme: params.theme },
      });

      // 3. Enfileirar na fila de geração
      enqueue(job);

      // 4. Gerar carrossel via IA
      const generatedContent = await aiService.generateCarousel(params);

      // 5. Salvar carrossel no banco
      const carousel = await carouselRepository.create({
        brandId: params.brandId,
        theme: params.theme,
        slides: generatedContent.slides,
      });

      // 6. Criar content_version (versão inicial)
      await contentVersionRepository.create({
        contentType: 'carousel',
        contentId: carousel.id,
        versionNumber: 1,
        data: { theme: carousel.theme, slides: carousel.slides },
        action: 'generated',
      });

      // 7. Marcar job como concluído
      completeJob(job.id, carousel.id);

      await generationJobRepository.update(job.id, {
        status: 'completed',
        resultId: carousel.id,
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
      setIsGenerating(false);
    }
  }, [enqueue, completeJob, failJob]);

  return {
    isGenerating,
    generateCarousel,
    error,
  };
}
