import { useState, useEffect, useCallback, useRef } from 'react';
import { generationJobRepository } from '../repositories/generation-job.repository';
import { useGenerationQueueStore } from '../stores/generation-queue.store';
import type { GenerationJob } from '../models/types';

const POLLING_INTERVAL_MS = 5000;

/**
 * ViewModel hook para visualização e monitoramento da fila de geração.
 *
 * - Carrega jobs do generationJobRepository.findAllByUser ao montar
 * - Fornece pendingCount e processingCount da queue store
 * - getQueuePosition: delega ao store's getQueuePosition
 * - Polling: usa useEffect com setInterval para atualizar a cada 5 segundos
 * - Gerencia estados de loading e erro
 *
 * Validates: Requirements 8.5, 8.6, 8.9, 8.10
 */
export function useGenerationQueue(): {
  jobs: GenerationJob[];
  pendingCount: number;
  processingCount: number;
  isLoading: boolean;
  getQueuePosition: (jobId: string) => number;
  error: Error | null;
} {
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const isMountedRef = useRef(true);

  const storeJobs = useGenerationQueueStore((state) => state.jobs);
  const getStoreQueuePosition = useGenerationQueueStore((state) => state.getQueuePosition);

  const pendingCount = storeJobs.filter((job) => job.status === 'pending').length;
  const processingCount = storeJobs.filter((job) => job.status === 'processing').length;

  /**
   * Busca todos os jobs do usuário no banco de dados.
   */
  const fetchJobs = useCallback(async () => {
    try {
      const fetchedJobs = await generationJobRepository.findAllByUser();
      if (isMountedRef.current) {
        setJobs(fetchedJobs);
        setError(null);
      }
    } catch (err) {
      if (isMountedRef.current) {
        const caughtError = err instanceof Error ? err : new Error(String(err));
        setError(caughtError);
      }
    }
  }, []);

  /**
   * Carrega os jobs inicialmente e configura o polling a cada 5 segundos.
   */
  useEffect(() => {
    isMountedRef.current = true;

    const loadInitial = async () => {
      setIsLoading(true);
      await fetchJobs();
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    };

    loadInitial();

    const intervalId = setInterval(() => {
      fetchJobs();
    }, POLLING_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      clearInterval(intervalId);
    };
  }, [fetchJobs]);

  /**
   * Retorna a posição de um job na fila de pending.
   * Delega ao store's getQueuePosition.
   */
  const getQueuePosition = useCallback(
    (jobId: string): number => {
      return getStoreQueuePosition(jobId);
    },
    [getStoreQueuePosition]
  );

  return {
    jobs,
    pendingCount,
    processingCount,
    isLoading,
    getQueuePosition,
    error,
  };
}
