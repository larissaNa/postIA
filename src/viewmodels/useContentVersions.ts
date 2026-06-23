import { useState, useEffect, useCallback } from 'react';
import { contentVersionRepository } from '../repositories/content-version.repository';
import type { ContentVersion, ContentEntityType, VersionAction } from '../models/types';

/**
 * ViewModel hook para gerenciamento de versionamento de conteúdo.
 *
 * - Lista versões ordenadas por version_number decrescente
 * - Restaura versão com confirmação (confirmação é responsabilidade da View, mas o hook valida)
 * - Cria versões automáticas ao editar/regenerar conteúdo
 * - Integração com content-version repository
 * - Gerenciamento de estados de loading e erro
 *
 * Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.9, 7.10
 */
export function useContentVersions(contentType: ContentEntityType, contentId: string) {
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Carrega as versões do conteúdo ao montar e quando contentType/contentId mudam.
   * Retorna versões ordenadas por version_number decrescente (Req 7.5).
   */
  useEffect(() => {
    let cancelled = false;

    async function loadVersions() {
      if (!contentId) {
        setVersions([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const data = await contentVersionRepository.findByContent(contentType, contentId);
        if (!cancelled) {
          // Ordenar por version_number decrescente (Req 7.5)
          const sorted = [...data].sort((a, b) => b.versionNumber - a.versionNumber);
          setVersions(sorted);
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

    loadVersions();

    return () => {
      cancelled = true;
    };
  }, [contentType, contentId]);

  /**
   * Restaura uma versão anterior do conteúdo (Req 7.6, 7.10).
   *
   * Fluxo:
   * 1. Busca a versão selecionada pelo versionId
   * 2. Retorna os dados da versão para que a View/ViewModel de conteúdo atualize o registro original
   * 3. Cria uma nova Content_Version com action "edited" e version_number incrementado
   * 4. Atualiza a lista local de versões
   *
   * A confirmação (Req 7.10) deve ser feita na View antes de chamar esta função.
   * Se a restauração falhar, exibe erro e mantém dados inalterados (Req 7.9).
   */
  const restoreVersion = useCallback(
    async (versionId: string): Promise<Record<string, unknown>> => {
      setError(null);

      try {
        // 1. Buscar a versão selecionada
        const version = await contentVersionRepository.findById(versionId);
        if (!version) {
          throw new Error('Versão não encontrada.');
        }

        // 2. Obter o número da versão mais recente para incrementar
        const latestVersionNumber = await contentVersionRepository.getLatestVersion(
          contentType,
          contentId
        );

        // 3. Criar nova Content_Version com dados restaurados (action: "edited", Req 7.6)
        const newVersion = await contentVersionRepository.create({
          contentType,
          contentId,
          versionNumber: latestVersionNumber + 1,
          data: version.data,
          action: 'edited',
        });

        // 4. Atualizar lista local de versões
        setVersions((prev) => [newVersion, ...prev]);

        // Retornar dados da versão para que a View atualize o conteúdo original
        return version.data;
      } catch (err) {
        const restoreError = err instanceof Error ? err : new Error(String(err));
        setError(restoreError);
        throw restoreError;
      }
    },
    [contentType, contentId]
  );

  /**
   * Cria uma nova versão automaticamente ao editar conteúdo (Req 7.2).
   *
   * Deve ser chamada quando o User salva alterações em um conteúdo existente.
   * O version_number é incrementado automaticamente em relação à versão mais recente.
   */
  const createVersion = useCallback(
    async (data: Record<string, unknown>, action: VersionAction): Promise<ContentVersion> => {
      setError(null);

      try {
        // Obter o número da versão mais recente
        const latestVersionNumber = await contentVersionRepository.getLatestVersion(
          contentType,
          contentId
        );

        // Criar nova versão com número incrementado
        const newVersion = await contentVersionRepository.create({
          contentType,
          contentId,
          versionNumber: latestVersionNumber + 1,
          data,
          action,
        });

        // Atualizar lista local de versões
        setVersions((prev) => [newVersion, ...prev]);

        return newVersion;
      } catch (err) {
        const createError = err instanceof Error ? err : new Error(String(err));
        setError(createError);
        throw createError;
      }
    },
    [contentType, contentId]
  );

  return {
    versions,
    isLoading,
    restoreVersion,
    createVersion,
    error,
  };
}
