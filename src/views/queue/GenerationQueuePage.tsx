import { useGenerationQueue } from '@/viewmodels/useGenerationQueue';
import { Card, CardContent } from '@/shared/components/ui/card';
import type { GenerationJobType, GenerationJobStatus } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const jobTypeLabels: Record<GenerationJobType, string> = {
  carousel: 'Carrossel',
  stories: 'Stories',
  idea_bank: 'Banco de Ideias',
  rewrite: 'Reescrita',
  planning: 'Planejamento',
};

const statusLabels: Record<GenerationJobStatus, string> = {
  pending: 'Pendente',
  processing: 'Processando',
  completed: 'Concluído',
  failed: 'Falhou',
};

const statusColors: Record<GenerationJobStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  processing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
};

// ============================================================
// Helper functions
// ============================================================

/**
 * Formata a data/hora de criação do job.
 * Como o tipo GenerationJob não expõe createdAt diretamente, utiliza startedAt como fallback.
 */
function formatJobTime(startedAt: string | null, completedAt: string | null): string {
  const dateStr = startedAt || completedAt;
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Calcula o tempo de processamento entre startedAt e completedAt.
 */
function formatProcessingTime(startedAt: string | null, completedAt: string | null): string | null {
  if (!startedAt || !completedAt) return null;
  const start = new Date(startedAt).getTime();
  const end = new Date(completedAt).getTime();
  const diffMs = end - start;
  if (diffMs < 0) return null;
  const seconds = Math.round(diffMs / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

// ============================================================
// Processing Indicator
// ============================================================

function ProcessingIndicator() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="relative flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500" />
      </span>
      <span className="text-xs text-blue-700 font-medium">Em processamento</span>
    </span>
  );
}

// ============================================================
// Queue Position Badge
// ============================================================

interface QueuePositionBadgeProps {
  position: number;
}

function QueuePositionBadge({ position }: QueuePositionBadgeProps) {
  if (position <= 0) return null;
  return (
    <span className="inline-flex items-center rounded-full bg-yellow-50 border border-yellow-200 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
      Posição na fila: {position}
    </span>
  );
}

// ============================================================
// Empty State
// ============================================================

function EmptyState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12">
        <p className="text-muted-foreground text-center">
          Nenhum job de geração encontrado.
        </p>
        <p className="text-sm text-muted-foreground text-center mt-2">
          Quando você solicitar uma geração de conteúdo, o progresso aparecerá aqui.
        </p>
      </CardContent>
    </Card>
  );
}

// ============================================================
// GenerationQueuePage
// ============================================================

export function GenerationQueuePage() {
  const {
    jobs,
    pendingCount,
    processingCount,
    isLoading,
    getQueuePosition,
    error,
  } = useGenerationQueue();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Fila de Geração</h1>
      </div>

      {/* Summary badges */}
      <div className="flex flex-wrap gap-3">
        <div className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
          <span className="h-2 w-2 rounded-full bg-yellow-500" />
          <span>Pendentes: <strong>{pendingCount}</strong></span>
        </div>
        <div className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
          <span className="h-2 w-2 rounded-full bg-blue-500" />
          <span>Processando: <strong>{processingCount}</strong></span>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
          {error.message || 'Ocorreu um erro ao carregar a fila de geração.'}
        </div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[30vh]">
          <p className="text-muted-foreground">Carregando fila de geração...</p>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState />
      ) : (
        /* Job list */
        <div className="space-y-3">
          {jobs.map((job) => {
            const position = job.status === 'pending' ? getQueuePosition(job.id) : 0;
            const processingTime = formatProcessingTime(job.startedAt, job.completedAt);

            return (
              <Card key={job.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    {/* Left: type + status */}
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">
                          {jobTypeLabels[job.jobType]}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[job.status]}`}
                        >
                          {statusLabels[job.status]}
                        </span>
                      </div>

                      {/* Processing indicator for active jobs */}
                      {job.status === 'processing' && <ProcessingIndicator />}

                      {/* Queue position for pending jobs */}
                      {job.status === 'pending' && <QueuePositionBadge position={position} />}

                      {/* Error message for failed jobs */}
                      {job.status === 'failed' && job.error && (
                        <p className="text-xs text-red-600 mt-1 line-clamp-2">
                          {job.error}
                        </p>
                      )}
                    </div>

                    {/* Right: time info */}
                    <div className="flex flex-col items-start sm:items-end gap-0.5 text-xs text-muted-foreground">
                      <span>{formatJobTime(job.startedAt, job.completedAt)}</span>
                      {processingTime && (
                        <span>Tempo: {processingTime}</span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
