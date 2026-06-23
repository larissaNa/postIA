import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { planningRepository } from '@/repositories/planning.repository';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';
import type { ContentPlan, ContentType } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const CATEGORY_LABELS: Record<ContentType, string> = {
  educativo: 'Educativo',
  venda: 'Venda',
  storytelling: 'Storytelling',
  autoridade: 'Autoridade',
  engajamento: 'Engajamento',
};

// ============================================================
// Loading Skeleton
// ============================================================

function PlanDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <div className="space-y-3 pt-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// PlanDetailPage
// ============================================================

export function PlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<ContentPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      navigate('/planning');
      return;
    }

    setIsLoading(true);
    setError(null);

    planningRepository
      .findById(id)
      .then((result) => {
        if (result) {
          setPlan(result);
        } else {
          setError('Plano não encontrado.');
        }
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : 'Erro ao carregar o plano.'
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id, navigate]);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <PlanDetailSkeleton />
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-col items-center justify-center min-h-[30vh] space-y-4">
          <div className="text-center space-y-2">
            <h2 className="text-xl font-semibold text-destructive">
              {error || 'Plano não encontrado'}
            </h2>
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar os detalhes deste plano.
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/planning')}>
            Voltar para planejamento
          </Button>
        </div>
      </div>
    );
  }

  // Group ideas by category
  const ideasByCategory = plan.planData.ideas.reduce(
    (acc, idea) => {
      if (!acc[idea.category]) {
        acc[idea.category] = [];
      }
      acc[idea.category].push(idea);
      return acc;
    },
    {} as Record<ContentType, typeof plan.planData.ideas>
  );

  const createdDate = new Date(plan.createdAt).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Detalhes do Plano</h1>
          <p className="text-muted-foreground mt-1">Criado em {createdDate}</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/planning')}>
          Voltar
        </Button>
      </div>

      {/* Plan Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Resumo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                Período
              </p>
              <p className="text-sm font-medium">{plan.periodDays} dias</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                Frequência sugerida
              </p>
              <p className="text-sm font-medium">
                {plan.suggestedFrequency} posts/semana
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                Total de ideias
              </p>
              <p className="text-sm font-medium">{plan.planData.ideas.length}</p>
            </div>
          </div>

          <div className="space-y-1 pt-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Objetivo
            </p>
            <p className="text-sm">{plan.objective}</p>
          </div>
        </CardContent>
      </Card>

      {/* Ideas grouped by category */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ideias de Conteúdo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {(Object.keys(ideasByCategory) as ContentType[]).map((category) => (
            <div key={category} className="space-y-3">
              <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {CATEGORY_LABELS[category]} ({ideasByCategory[category].length})
              </h4>
              <ul className="space-y-2">
                {ideasByCategory[category].map((idea, index) => (
                  <li
                    key={index}
                    className="rounded-md border border-border p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">{idea.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {idea.description}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        Dia {idea.suggestedDay}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
