import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { useBrands } from '@/viewmodels/useBrands';
import { useContentPlan } from '@/viewmodels/useContentPlan';
import { contentPlanSchema, type ContentPlanInput } from '@/models/schemas/planning.schema';
import { Button } from '@/shared/components/ui/button';
import { Textarea } from '@/shared/components/ui/textarea';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';
import type { ContentPlan, ContentType, PlanPeriod } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const PERIOD_OPTIONS: { value: string; label: string }[] = [
  { value: '7', label: '7 dias' },
  { value: '15', label: '15 dias' },
  { value: '30', label: '30 dias' },
];

const CATEGORY_LABELS: Record<ContentType, string> = {
  educativo: 'Educativo',
  venda: 'Venda',
  storytelling: 'Storytelling',
  autoridade: 'Autoridade',
  engajamento: 'Engajamento',
};

const MAX_RETRY_ATTEMPTS = 3;

// ============================================================
// Loading Skeleton
// ============================================================

function PlanGeneratingSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-48" />
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-4 w-32" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Generated Plan Display
// ============================================================

function GeneratedPlanDisplay({
  plan,
  onViewDetail,
}: {
  plan: ContentPlan;
  onViewDetail: () => void;
}) {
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

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">Plano Gerado</CardTitle>
          <Button variant="outline" size="sm" onClick={onViewDetail}>
            Ver detalhes completos
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Plan summary */}
        <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
          <div className="text-sm">
            <span className="text-muted-foreground">Período:</span>{' '}
            <span className="font-medium">{plan.periodDays} dias</span>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">Frequência sugerida:</span>{' '}
            <span className="font-medium">{plan.suggestedFrequency} posts/semana</span>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">Total de ideias:</span>{' '}
            <span className="font-medium">{plan.planData.ideas.length}</span>
          </div>
        </div>

        {/* Ideas grouped by category */}
        <div className="space-y-4">
          {(Object.keys(ideasByCategory) as ContentType[]).map((category) => (
            <div key={category} className="space-y-2">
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
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// ContentPlanningPage
// ============================================================

export function ContentPlanningPage() {
  const navigate = useNavigate();
  const { brands, isLoading: isBrandsLoading } = useBrands();
  const { generatePlan, isGenerating } = useContentPlan();
  const [generatedPlan, setGeneratedPlan] = useState<ContentPlan | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ContentPlanInput>({
    resolver: zodResolver(contentPlanSchema),
    defaultValues: {
      brandId: '',
      objective: '',
      periodDays: '7' as unknown as number,
    },
  });

  const onSubmit = useCallback(
    async (data: ContentPlanInput) => {
      setGenerateError(null);
      setGeneratedPlan(null);

      try {
        const plan = await generatePlan({
          brandId: data.brandId,
          objective: data.objective,
          periodDays: data.periodDays as PlanPeriod,
        });
        setGeneratedPlan(plan);
        setRetryCount(0);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erro ao gerar o plano de conteúdo.';
        setGenerateError(errorMessage);
      }
    },
    [generatePlan]
  );

  const handleRetry = useCallback(async () => {
    if (retryCount >= MAX_RETRY_ATTEMPTS - 1) {
      setGenerateError(
        'Número máximo de tentativas atingido. Tente novamente mais tarde.'
      );
      return;
    }

    setRetryCount((prev) => prev + 1);
    setGenerateError(null);

    const values = getValues();
    try {
      const plan = await generatePlan({
        brandId: values.brandId,
        objective: values.objective,
        periodDays: values.periodDays as PlanPeriod,
      });
      setGeneratedPlan(plan);
      setRetryCount(0);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Erro ao gerar o plano de conteúdo.';
      setGenerateError(errorMessage);
    }
  }, [retryCount, getValues, generatePlan]);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Planejamento de Conteúdo</h1>
        <p className="text-muted-foreground mt-1">
          Gere um plano de conteúdo com IA para sua marca.
        </p>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Nova Solicitação</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Brand Select */}
            <div className="space-y-2">
              <Label htmlFor="brandId">Marca</Label>
              {isBrandsLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <select
                  id="brandId"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  {...register('brandId')}
                  aria-invalid={!!errors.brandId}
                  disabled={isGenerating}
                >
                  <option value="">Selecione uma marca</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
              )}
              {errors.brandId && (
                <p className="text-sm text-destructive">{errors.brandId.message}</p>
              )}
            </div>

            {/* Objective */}
            <div className="space-y-2">
              <Label htmlFor="objective">Objetivo</Label>
              <Textarea
                id="objective"
                placeholder="Descreva o objetivo do planejamento (máx. 500 caracteres)"
                maxLength={500}
                {...register('objective')}
                aria-invalid={!!errors.objective}
                disabled={isGenerating}
              />
              {errors.objective && (
                <p className="text-sm text-destructive">{errors.objective.message}</p>
              )}
            </div>

            {/* Period Select */}
            <div className="space-y-2">
              <Label htmlFor="periodDays">Período</Label>
              <select
                id="periodDays"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                {...register('periodDays')}
                aria-invalid={!!errors.periodDays}
                disabled={isGenerating}
              >
                {PERIOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {errors.periodDays && (
                <p className="text-sm text-destructive">{errors.periodDays.message}</p>
              )}
            </div>

            {/* Submit */}
            <div className="pt-4">
              <Button type="submit" disabled={isGenerating || isBrandsLoading}>
                {isGenerating ? 'Gerando plano...' : 'Gerar Plano'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Loading state */}
      {isGenerating && <PlanGeneratingSkeleton />}

      {/* Error state with retry */}
      {generateError && !isGenerating && (
        <Card>
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-destructive">
                  Erro ao gerar plano
                </h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  {generateError}
                </p>
              </div>
              {retryCount < MAX_RETRY_ATTEMPTS - 1 && (
                <Button variant="outline" onClick={handleRetry} disabled={isGenerating}>
                  Tentar novamente ({MAX_RETRY_ATTEMPTS - 1 - retryCount}{' '}
                  {MAX_RETRY_ATTEMPTS - 1 - retryCount === 1
                    ? 'tentativa restante'
                    : 'tentativas restantes'}
                  )
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generated plan display */}
      {generatedPlan && !isGenerating && (
        <GeneratedPlanDisplay
          plan={generatedPlan}
          onViewDetail={() => navigate(`/planning/${generatedPlan.id}`)}
        />
      )}
    </div>
  );
}
