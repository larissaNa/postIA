import { useState, useEffect, useCallback } from 'react';
import { ideaBankRepository } from '../repositories/idea-bank.repository';
import { generationJobRepository } from '../repositories/generation-job.repository';
import { contentVersionRepository } from '../repositories/content-version.repository';
import { useGenerationQueueStore } from '../stores/generation-queue.store';
import { generateIdeaBankSchema } from '../models/schemas/idea-bank.schema';
import { aiService } from '../services/ai/ai.service';
import type { IdeaBank, IdeaItem, ContentType, GenerateIdeaBankParams } from '../models/types';

/**
 * ViewModel hook para gerenciamento de Banco de Ideias.
 *
 * - Carrega idea banks por brand ao montar (quando brandId fornecido)
 * - Valida parâmetros com generateIdeaBankSchema antes de submeter
 * - Cria GenerationJob no DB → Enfileira na queue store → Chama AI Service →
 *   Salva resultado via ideaBankRepository → Cria content_version →
 *   completeJob na store / failJob em caso de erro
 * - filterByCategory: filtra ideias de todos os bancos por categoria
 * - Gerencia estados de loading, generating e erro
 *
 * Validates: Requirements 3.1, 3.3, 3.4, 3.8, 3.9, 3.10, 3.11
 */
export function useIdeaBank(brandId?: string) {
  const [ideaBanks, setIdeaBanks] = useState<IdeaBank[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const enqueue = useGenerationQueueStore((state) => state.enqueue);
  const completeJob = useGenerationQueueStore((state) => state.completeJob);
  const failJob = useGenerationQueueStore((state) => state.failJob);

  /**
   * Carrega os idea banks da brand ao montar e quando brandId muda.
   */
  useEffect(() => {
    if (!brandId) {
      setIdeaBanks([]);
      return;
    }

    let cancelled = false;

    async function loadIdeaBanks() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await ideaBankRepository.findAllByBrand(brandId!);
        if (!cancelled) {
          setIdeaBanks(data);
        }
      } catch (err) {
        if (!cancelled) {
          const loadError = err instanceof Error ? err : new Error(String(err));
          setError(loadError);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadIdeaBanks();

    return () => {
      cancelled = true;
    };
  }, [brandId]);

  /**
   * Gera um novo banco de ideias:
   * 1. Valida params com generateIdeaBankSchema
   * 2. Cria um GenerationJob no DB com jobType 'idea_bank'
   * 3. Enfileira o job na fila de geração (Zustand store)
   * 4. Chama AI_Service para gerar ideias
   * 5. Salva o IdeaBank no repositório
   * 6. Cria content_version com action 'generated'
   * 7. Completa o job na fila e atualiza no DB
   */
  const generateIdeaBank = useCallback(
    async (params: GenerateIdeaBankParams): Promise<void> => {
      setError(null);

      // 1. Valida com schema antes de submeter
      const validation = generateIdeaBankSchema.safeParse(params);
      if (!validation.success) {
        const validationError = new Error(
          `Validação falhou: ${validation.error.issues.map((i) => i.message).join(', ')}`
        );
        setError(validationError);
        throw validationError;
      }

      setIsGenerating(true);

      let job;

      try {
        // 2. Cria o job no banco de dados
        job = await generationJobRepository.create({
          jobType: 'idea_bank',
          payload: {
            brandId: params.brandId,
            periodDays: params.periodDays,
            quantity: params.quantity,
          },
        });

        // 3. Enfileira o job na fila de geração (client-side)
        enqueue(job);

        // 4. Gerar ideias via AI_Service
        const generatedContent = await aiService.generateIdeaBank(params);

        // 5. Salvar IdeaBank no repositório
        const ideaBank = await ideaBankRepository.create({
          brandId: params.brandId,
          periodDays: params.periodDays,
          quantity: params.quantity,
          ideas: generatedContent.ideas,
        });

        // 6. Criar content_version com action 'generated'
        await contentVersionRepository.create({
          contentType: 'idea',
          contentId: ideaBank.id,
          versionNumber: 1,
          data: {
            periodDays: ideaBank.periodDays,
            quantity: ideaBank.quantity,
            ideas: ideaBank.ideas,
          },
          action: 'generated',
        });

        // 7. Completar job na fila e atualizar no DB
        completeJob(job.id, ideaBank.id);

        await generationJobRepository.update(job.id, {
          status: 'completed',
          resultId: ideaBank.id,
          completedAt: new Date().toISOString(),
        });

        // Atualizar lista local de idea banks
        if (brandId && params.brandId === brandId) {
          setIdeaBanks((prev) => [...prev, ideaBank]);
        }
      } catch (err) {
        const generateError = err instanceof Error ? err : new Error(String(err));
        setError(generateError);

        // Marcar job como falho (se foi criado)
        if (job) {
          failJob(job.id, generateError.message);

          await generationJobRepository.update(job.id, {
            status: 'failed',
            completedAt: new Date().toISOString(),
            error: generateError.message.substring(0, 2000),
          }).catch(() => {
            // Silenciar erro ao atualizar job falho para não sobrescrever o erro original
          });
        }

        throw generateError;
      } finally {
        setIsGenerating(false);
      }
    },
    [brandId, enqueue, completeJob, failJob]
  );

  /**
   * Filtra ideias de todos os bancos por categoria.
   * Se category for null, retorna array vazio (mostrar todas é tratado na UI).
   */
  const filterByCategory = useCallback(
    (category: ContentType | null): IdeaItem[] => {
      if (category === null) {
        return [];
      }

      return ideaBanks.flatMap((bank) =>
        bank.ideas.filter((idea) => idea.category === category)
      );
    },
    [ideaBanks]
  );

  return {
    ideaBanks,
    isLoading,
    isGenerating,
    generateIdeaBank,
    filterByCategory,
    error,
  };
}
