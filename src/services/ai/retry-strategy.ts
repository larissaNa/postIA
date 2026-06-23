export interface RetryConfig {
  maxAttempts: number;
  timeoutMs: number;
  backoffMs: number[];
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  timeoutMs: 60000,
  backoffMs: [1000, 2000, 4000],
};

/**
 * Configuração de retry para geração de banco de ideias.
 * Timeout de 90s devido à quantidade de ideias geradas (10-50).
 */
export const IDEA_BANK_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  timeoutMs: 90000,
  backoffMs: [1000, 2000, 4000],
};

/**
 * Configuração de retry para planejamento inteligente.
 * Timeout de 180s devido à complexidade da geração de calendário de 30 dias.
 */
export const PLANNING_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  timeoutMs: 180000,
  backoffMs: [2000, 4000, 8000],
};

/**
 * Executa uma operação assíncrona com retry e exponential backoff.
 *
 * - Máximo de 3 tentativas
 * - Timeout de 60s por tentativa
 * - Backoff exponencial: 1s, 2s, 4s entre tentativas
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
  onAttempt?: (attempt: number) => void
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      if (onAttempt) {
        onAttempt(attempt);
      }

      const result = await withTimeout(operation(), config.timeoutMs);
      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Se é a última tentativa, não aguardar backoff
      if (attempt < config.maxAttempts) {
        const delayMs = config.backoffMs[attempt - 1] ?? config.backoffMs[config.backoffMs.length - 1];
        await delay(delayMs);
      }
    }
  }

  throw lastError ?? new Error('Todas as tentativas falharam');
}

/**
 * Envolve uma promise com um timeout.
 * Se a promise não resolver dentro do tempo limite, rejeita com erro de timeout.
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout: operação não concluída em ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
