import { useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { aiService } from '../services/ai/ai.service';
import { planningRepository } from '../repositories/planning.repository';
import type { ContentPlan, GenerateContentPlanParams } from '../models/types';

const PLANS_QUERY_KEY = ['content-plans'] as const;

/**
 * ViewModel hook para planejamento de conteúdo com IA.
 *
 * - generatePlan: gera um plano via AI_Service e salva no PlanningRepository
 * - plans: lista de planos do usuário via TanStack Query (com cache e refetch automático)
 * - Gerencia estados de loading (isGenerating, isLoading) e erro
 *
 * Validates: Requirements 4.1, 4.4, 4.5, 5.1, 5.4, 5.9, 5.10
 */
export function useContentPlan() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<Error | null>(null);
  const queryClient = useQueryClient();

  // Lista de planos do usuário via TanStack Query
  const {
    data: plans = [],
    isLoading,
    error: queryError,
  } = useQuery<ContentPlan[], Error>({
    queryKey: PLANS_QUERY_KEY,
    queryFn: () => planningRepository.findAllByUser(),
  });

  /**
   * Gera um plano de conteúdo via IA e salva no repositório.
   * Após salvar, invalida o cache da query para refletir o novo plano na lista.
   */
  const generatePlan = useCallback(async (params: GenerateContentPlanParams): Promise<ContentPlan> => {
    setIsGenerating(true);
    setGenerateError(null);

    try {
      // Gera o plano via AI Service
      const generatedPlan = await aiService.generateContentPlan(params);

      // Salva o plano no repositório
      const savedPlan = await planningRepository.create({
        brandId: params.brandId,
        objective: params.objective,
        periodDays: params.periodDays,
        planData: { ideas: generatedPlan.ideas },
        suggestedFrequency: generatedPlan.suggestedFrequency,
      });

      // Invalida cache para refletir o novo plano na lista
      await queryClient.invalidateQueries({ queryKey: PLANS_QUERY_KEY });

      return savedPlan;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setGenerateError(error);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, [queryClient]);

  // Combina erros de geração e de query
  const error = generateError || queryError || null;

  return {
    isGenerating,
    generatePlan,
    plans,
    isLoading,
    error,
  };
}
