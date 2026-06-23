import { useState, useEffect, useCallback } from 'react';
import { brandKnowledgeRepository } from '../repositories/brand-knowledge.repository';
import type { BrandKnowledge, CreateBrandKnowledgeDTO, UpdateBrandKnowledgeDTO } from '../models/types';

/**
 * ViewModel hook para gerenciamento de Brand Knowledge (CRUD).
 *
 * - Carrega brand knowledge ao montar (useEffect com brandId)
 * - createKnowledge: cria registro via repository, trata erro de UNIQUE constraint (redireciona para edição)
 * - updateKnowledge: atualiza registro existente via repository
 * - Gerencia estados de loading e erro
 *
 * Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.10, 5.11
 */
export function useBrandKnowledge(brandId: string) {
  const [knowledge, setKnowledge] = useState<BrandKnowledge | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Carrega o Brand Knowledge ao montar e quando brandId muda.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadKnowledge() {
      setIsLoading(true);
      setError(null);

      try {
        const data = await brandKnowledgeRepository.findByBrandId(brandId);
        if (!cancelled) {
          setKnowledge(data);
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

    loadKnowledge();

    return () => {
      cancelled = true;
    };
  }, [brandId]);

  /**
   * Cria um novo registro de Brand Knowledge.
   * Se a marca já possuir um registro (UNIQUE constraint), recarrega o existente
   * para redirecionar o usuário para edição.
   */
  const createKnowledge = useCallback(
    async (data: CreateBrandKnowledgeDTO): Promise<BrandKnowledge> => {
      setError(null);

      try {
        const created = await brandKnowledgeRepository.create(data);
        setKnowledge(created);
        return created;
      } catch (err) {
        const createError = err instanceof Error ? err : new Error(String(err));

        // Handle UNIQUE constraint: brand already has knowledge, redirect to edit
        if (createError.message.includes('já possui um registro de Brand Knowledge')) {
          const existing = await brandKnowledgeRepository.findByBrandId(brandId);
          if (existing) {
            setKnowledge(existing);
          }
          setError(createError);
          throw createError;
        }

        setError(createError);
        throw createError;
      }
    },
    [brandId]
  );

  /**
   * Atualiza o registro de Brand Knowledge existente.
   */
  const updateKnowledge = useCallback(
    async (data: UpdateBrandKnowledgeDTO): Promise<BrandKnowledge> => {
      setError(null);

      if (!knowledge) {
        const noKnowledgeError = new Error(
          'Nenhum registro de Brand Knowledge encontrado para atualizar.'
        );
        setError(noKnowledgeError);
        throw noKnowledgeError;
      }

      try {
        const updated = await brandKnowledgeRepository.update(knowledge.id, data);
        setKnowledge(updated);
        return updated;
      } catch (err) {
        const updateError = err instanceof Error ? err : new Error(String(err));
        setError(updateError);
        throw updateError;
      }
    },
    [knowledge]
  );

  return {
    knowledge,
    isLoading,
    createKnowledge,
    updateKnowledge,
    error,
  };
}
