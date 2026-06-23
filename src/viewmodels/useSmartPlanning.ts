import { useState, useCallback } from 'react';
import { smartPlanningSchema } from '../models/schemas/smart-planning.schema';
import { generationJobRepository } from '../repositories/generation-job.repository';
import { postRepository } from '../repositories/post.repository';
import { carouselRepository } from '../repositories/carousel.repository';
import { storyRepository } from '../repositories/story.repository';
import { contentVersionRepository } from '../repositories/content-version.repository';
import { calendarRepository } from '../repositories/calendar.repository';
import { aiService } from '../services/ai/ai.service';
import { useGenerationQueueStore } from '../stores/generation-queue.store';
import type {
  GenerateSmartPlanningParams,
  PlanningCalendarItem,
  GeneratedPostContent,
  GeneratedCarouselContent,
  GeneratedStoryContent,
} from '../models/types';

/**
 * ViewModel hook para planejamento inteligente de calendário de 30 dias.
 *
 * - Valida parâmetros com smartPlanningSchema antes de submeter
 * - Calcula estimatedTime = 15 * (postsCount + carouselsCount + storiesCount) segundos
 * - Cria um GenerationJob via generationJobRepository.create com jobType 'planning'
 * - Enfileira o job na generation queue store
 * - Ao concluir a geração: salva cada item individualmente (posts via postRepository,
 *   carrosséis via carouselRepository, stories via storyRepository)
 * - Cria content_version para cada item salvo
 * - Gerencia estados de loading (isGenerating) e erro
 *
 * Validates: Requirements 9.1, 9.2, 9.3, 9.7, 9.10, 9.11, 9.13
 */
export function useSmartPlanning() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [estimatedTime, setEstimatedTime] = useState(0);

  const enqueue = useGenerationQueueStore((state) => state.enqueue);
  const completeJob = useGenerationQueueStore((state) => state.completeJob);
  const failJob = useGenerationQueueStore((state) => state.failJob);

  /**
   * Salva um item de post individualmente e cria content_version.
   */
  const savePostItem = useCallback(
    async (item: PlanningCalendarItem, brandId: string): Promise<string> => {
      const content = item.content as GeneratedPostContent;

      const post = await postRepository.create({
        brandId,
        title: content.title,
        caption: content.caption,
        cta: content.cta,
        hashtags: content.hashtags,
        visualSuggestion: content.visualSuggestion,
        platform: 'instagram',
        contentType: 'educativo',
        topic: item.title,
        status: 'draft',
      });

      await contentVersionRepository.create({
        contentType: 'post',
        contentId: post.id,
        versionNumber: 1,
        data: {
          title: post.title,
          caption: post.caption,
          cta: post.cta,
          hashtags: post.hashtags,
          visualSuggestion: post.visualSuggestion,
        },
        action: 'generated',
      });

      return post.id;
    },
    []
  );

  /**
   * Salva um item de carrossel individualmente e cria content_version.
   */
  const saveCarouselItem = useCallback(
    async (item: PlanningCalendarItem, brandId: string): Promise<string> => {
      const content = item.content as GeneratedCarouselContent;

      const carousel = await carouselRepository.create({
        brandId,
        theme: item.title,
        slides: content.slides,
      });

      await contentVersionRepository.create({
        contentType: 'carousel',
        contentId: carousel.id,
        versionNumber: 1,
        data: { theme: carousel.theme, slides: carousel.slides },
        action: 'generated',
      });

      return carousel.id;
    },
    []
  );

  /**
   * Salva um item de stories individualmente e cria content_version.
   */
  const saveStoryItem = useCallback(
    async (item: PlanningCalendarItem, brandId: string): Promise<string> => {
      const content = item.content as GeneratedStoryContent;

      const storySequence = await storyRepository.create({
        brandId,
        theme: item.title,
        storyCount: content.stories.length,
        stories: content.stories,
      });

      await contentVersionRepository.create({
        contentType: 'story',
        contentId: storySequence.id,
        versionNumber: 1,
        data: { theme: storySequence.theme, stories: storySequence.stories },
        action: 'generated',
      });

      return storySequence.id;
    },
    []
  );

  /**
   * Gera um planejamento inteligente de 30 dias:
   * 1. Valida parâmetros com o schema Zod
   * 2. Calcula estimativa de tempo (15s × total itens)
   * 3. Cria um GenerationJob (status: pending) no banco com jobType 'planning'
   * 4. Enfileira o job na fila de geração (Zustand store)
   * 5. Chama o AI_Service para gerar o planejamento completo
   * 6. Salva cada conteúdo individualmente no repositório correspondente
   * 7. Cria content_version para cada item salvo
   * 8. Cria calendar_events para posts (agenda no calendário)
   * 9. Marca o job como completed
   * 10. Retorna os itens gerados para exibição na UI
   */
  const generatePlanning = useCallback(
    async (params: GenerateSmartPlanningParams): Promise<PlanningCalendarItem[]> => {
      setIsGenerating(true);
      setError(null);

      // 1. Validação via schema
      const validation = smartPlanningSchema.safeParse(params);
      if (!validation.success) {
        const validationError = new Error(
          `Validação falhou: ${validation.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`
        );
        setError(validationError);
        setIsGenerating(false);
        throw validationError;
      }

      // 2. Calcular estimativa de tempo
      const totalItems = params.postsCount + params.carouselsCount + params.storiesCount;
      const estimated = 15 * totalItems;
      setEstimatedTime(estimated);

      let job;

      try {
        // 3. Criar GenerationJob no banco
        job = await generationJobRepository.create({
          jobType: 'planning',
          payload: {
            brandId: params.brandId,
            objective: params.objective,
            postsCount: params.postsCount,
            carouselsCount: params.carouselsCount,
            storiesCount: params.storiesCount,
          },
        });

        // 4. Enfileirar na fila de geração
        enqueue(job);

        // 5. Gerar planejamento via IA
        const planningContent = await aiService.generateSmartPlanning(params);

        // 6, 7 & 8. Salvar cada item individualmente com content_version + calendar events
        const today = new Date();

        for (const item of planningContent.items) {
          let savedId: string | null = null;

          switch (item.contentType) {
            case 'post':
              savedId = await savePostItem(item, params.brandId);
              break;
            case 'carousel':
              savedId = await saveCarouselItem(item, params.brandId);
              break;
            case 'story':
              savedId = await saveStoryItem(item, params.brandId);
              break;
          }

          // Criar evento no calendário para posts (podem ser agendados)
          if (item.contentType === 'post' && savedId) {
            const scheduledDate = new Date(today);
            scheduledDate.setDate(today.getDate() + item.day - 1);
            const dateStr = scheduledDate.toISOString().split('T')[0];

            try {
              await calendarRepository.createEvent({
                postId: savedId,
                scheduledDate: dateStr,
              });
            } catch {
              // Se falhar ao criar evento, não interrompe o fluxo
              // O post ainda foi salvo com sucesso
            }
          }
        }

        // 9. Marcar job como concluído
        completeJob(job.id, job.id);

        await generationJobRepository.update(job.id, {
          status: 'completed',
          resultId: job.id,
          completedAt: new Date().toISOString(),
        });

        // 10. Retornar itens gerados
        return planningContent.items;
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
    },
    [enqueue, completeJob, failJob, savePostItem, saveCarouselItem, saveStoryItem]
  );

  return {
    isGenerating,
    generatePlanning,
    estimatedTime,
    error,
  };
}
