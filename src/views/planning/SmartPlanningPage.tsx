import { useState, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrands } from '@/viewmodels/useBrands';
import { useSmartPlanning } from '@/viewmodels/useSmartPlanning';
import { smartPlanningSchema, type SmartPlanningInput } from '@/models/schemas/smart-planning.schema';
import { Button } from '@/shared/components/ui/button';
import { Textarea } from '@/shared/components/ui/textarea';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';
import type { PlanningCalendarItem } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const DEFAULT_POSTS_COUNT = 10;
const DEFAULT_CAROUSELS_COUNT = 5;
const DEFAULT_STORIES_COUNT = 5;

const CONTENT_TYPE_LABELS: Record<PlanningCalendarItem['contentType'], string> = {
  post: 'Post',
  carousel: 'Carrossel',
  story: 'Story',
};

const CONTENT_TYPE_COLORS: Record<PlanningCalendarItem['contentType'], string> = {
  post: 'bg-blue-100 text-blue-800 border-blue-200',
  carousel: 'bg-purple-100 text-purple-800 border-purple-200',
  story: 'bg-orange-100 text-orange-800 border-orange-200',
};

// ============================================================
// Time Estimate Display
// ============================================================

function TimeEstimateDisplay({ totalItems }: { totalItems: number }) {
  const estimatedSeconds = 15 * totalItems;
  const minutes = Math.floor(estimatedSeconds / 60);
  const seconds = estimatedSeconds % 60;

  const formattedTime = minutes > 0
    ? `${minutes}min ${seconds > 0 ? `${seconds}s` : ''}`
    : `${seconds}s`;

  return (
    <div className="rounded-md border border-border bg-muted/50 p-3">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Tempo estimado de geração:</span>
        <span className="font-medium">{formattedTime}</span>
        <span className="text-muted-foreground">({totalItems} itens × 15s)</span>
      </div>
    </div>
  );
}

// ============================================================
// Progress Indicator
// ============================================================

function GenerationProgress({ estimatedTime }: { estimatedTime: number }) {
  const minutes = Math.floor(estimatedTime / 60);
  const seconds = estimatedTime % 60;

  const formattedTime = minutes > 0
    ? `${minutes}min ${seconds > 0 ? `${seconds}s` : ''}`
    : `${seconds}s`;

  return (
    <Card>
      <CardContent className="py-6">
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="relative">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-muted border-t-primary" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Gerando planejamento...</h3>
            <p className="text-sm text-muted-foreground">
              Estamos criando seu calendário de 30 dias com IA. Tempo estimado: {formattedTime}
            </p>
          </div>
          <div className="w-full max-w-xs">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full animate-pulse rounded-full bg-primary/60" style={{ width: '60%' }} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Calendar Display
// ============================================================

function CalendarDisplay({ items }: { items: PlanningCalendarItem[] }) {
  // Group items by day
  const itemsByDay = useMemo(() => {
    const grouped: Record<number, PlanningCalendarItem[]> = {};
    for (const item of items) {
      if (!grouped[item.day]) {
        grouped[item.day] = [];
      }
      grouped[item.day].push(item);
    }
    return grouped;
  }, [items]);

  // Summary counts
  const summary = useMemo(() => {
    const counts = { post: 0, carousel: 0, story: 0 };
    for (const item of items) {
      counts[item.contentType]++;
    }
    return counts;
  }, [items]);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">Calendário de 30 Dias</CardTitle>
          <div className="flex gap-3 text-xs">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm bg-blue-100 border border-blue-200" />
              Posts ({summary.post})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm bg-purple-100 border border-purple-200" />
              Carrosséis ({summary.carousel})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm bg-orange-100 border border-orange-200" />
              Stories ({summary.story})
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 gap-2">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => {
            const dayItems = itemsByDay[day] || [];
            return (
              <div
                key={day}
                className="min-h-[80px] rounded-md border border-border p-1.5 flex flex-col"
              >
                <span className="text-xs font-medium text-muted-foreground mb-1">
                  Dia {day}
                </span>
                <div className="flex-1 space-y-1">
                  {dayItems.map((item, idx) => (
                    <div
                      key={idx}
                      className={`rounded px-1.5 py-0.5 text-[10px] leading-tight border ${CONTENT_TYPE_COLORS[item.contentType]}`}
                      title={item.title}
                    >
                      <span className="font-medium">{CONTENT_TYPE_LABELS[item.contentType]}</span>
                      <p className="truncate">{item.title}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// SmartPlanningPage
// ============================================================

export function SmartPlanningPage() {
  const navigate = useNavigate();
  const { brands, isLoading: isBrandsLoading } = useBrands();
  const { generatePlanning, isGenerating, estimatedTime, error: hookError } = useSmartPlanning();
  const [generatedItems, setGeneratedItems] = useState<PlanningCalendarItem[] | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SmartPlanningInput>({
    resolver: zodResolver(smartPlanningSchema),
    defaultValues: {
      brandId: '',
      objective: '',
      postsCount: DEFAULT_POSTS_COUNT,
      carouselsCount: DEFAULT_CAROUSELS_COUNT,
      storiesCount: DEFAULT_STORIES_COUNT,
    },
  });

  // Watch quantity fields for live time estimate
  const postsCount = watch('postsCount');
  const carouselsCount = watch('carouselsCount');
  const storiesCount = watch('storiesCount');
  const totalItems = (Number(postsCount) || 0) + (Number(carouselsCount) || 0) + (Number(storiesCount) || 0);

  const onSubmit = useCallback(
    async (data: SmartPlanningInput) => {
      setGenerateError(null);
      setGeneratedItems(null);

      try {
        const items = await generatePlanning({
          brandId: data.brandId,
          objective: data.objective,
          postsCount: Number(data.postsCount),
          carouselsCount: Number(data.carouselsCount),
          storiesCount: Number(data.storiesCount),
        });
        setGeneratedItems(items);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Erro ao gerar o planejamento inteligente.';
        setGenerateError(errorMessage);
      }
    },
    [generatePlanning]
  );

  const handleRetry = useCallback(() => {
    setGenerateError(null);
  }, []);

  // Combine hook error and local error
  const displayError = generateError || (hookError?.message ?? null);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Planejamento Inteligente</h1>
        <p className="text-muted-foreground mt-1">
          Gere automaticamente um calendário de 30 dias com posts, carrosséis e stories.
        </p>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Configurar Planejamento</CardTitle>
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
              <Label htmlFor="objective">Objetivo de Marketing</Label>
              <Textarea
                id="objective"
                placeholder="Descreva o objetivo do planejamento (10-1000 caracteres)"
                maxLength={1000}
                rows={4}
                {...register('objective')}
                aria-invalid={!!errors.objective}
                disabled={isGenerating}
              />
              {errors.objective && (
                <p className="text-sm text-destructive">{errors.objective.message}</p>
              )}
            </div>

            {/* Quantity Fields */}
            <div className="space-y-3">
              <Label className="text-base font-medium">Quantidades</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Posts Count */}
                <div className="space-y-2">
                  <Label htmlFor="postsCount" className="text-sm">
                    Posts (5-30)
                  </Label>
                  <Input
                    id="postsCount"
                    type="number"
                    min={5}
                    max={30}
                    {...register('postsCount', { valueAsNumber: true })}
                    aria-invalid={!!errors.postsCount}
                    disabled={isGenerating}
                  />
                  {errors.postsCount && (
                    <p className="text-sm text-destructive">{errors.postsCount.message}</p>
                  )}
                </div>

                {/* Carousels Count */}
                <div className="space-y-2">
                  <Label htmlFor="carouselsCount" className="text-sm">
                    Carrosséis (2-15)
                  </Label>
                  <Input
                    id="carouselsCount"
                    type="number"
                    min={2}
                    max={15}
                    {...register('carouselsCount', { valueAsNumber: true })}
                    aria-invalid={!!errors.carouselsCount}
                    disabled={isGenerating}
                  />
                  {errors.carouselsCount && (
                    <p className="text-sm text-destructive">{errors.carouselsCount.message}</p>
                  )}
                </div>

                {/* Stories Count */}
                <div className="space-y-2">
                  <Label htmlFor="storiesCount" className="text-sm">
                    Stories (2-15)
                  </Label>
                  <Input
                    id="storiesCount"
                    type="number"
                    min={2}
                    max={15}
                    {...register('storiesCount', { valueAsNumber: true })}
                    aria-invalid={!!errors.storiesCount}
                    disabled={isGenerating}
                  />
                  {errors.storiesCount && (
                    <p className="text-sm text-destructive">{errors.storiesCount.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Time Estimate */}
            {totalItems > 0 && <TimeEstimateDisplay totalItems={totalItems} />}

            {/* Submit */}
            <div className="pt-4">
              <Button type="submit" disabled={isGenerating || isBrandsLoading}>
                {isGenerating ? 'Gerando planejamento...' : 'Gerar Planejamento'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Progress indicator during generation */}
      {isGenerating && <GenerationProgress estimatedTime={estimatedTime || 15 * totalItems} />}

      {/* Error state with retry */}
      {displayError && !isGenerating && (
        <Card>
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-destructive">
                  Erro ao gerar planejamento
                </h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  {displayError}
                </p>
              </div>
              <Button variant="outline" onClick={handleRetry} disabled={isGenerating}>
                Tentar novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generated calendar display */}
      {generatedItems && !isGenerating && !displayError && (
        <>
          {generatedItems.length > 0 ? (
            <div className="space-y-4">
              <CalendarDisplay items={generatedItems} />
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => navigate('/calendar')}>
                  Ir para o Calendário
                </Button>
                <Button variant="outline" onClick={() => navigate('/content/library')}>
                  Ver na Biblioteca
                </Button>
              </div>
            </div>
          ) : (
            <Card>
              <CardContent className="py-6">
                <div className="flex flex-col items-center space-y-4 text-center">
                  <h3 className="text-lg font-semibold text-green-700">
                    Planejamento gerado com sucesso!
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Os conteúdos foram salvos e agendados no calendário.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button onClick={() => navigate('/calendar')}>
                      Ir para o Calendário
                    </Button>
                    <Button variant="outline" onClick={() => navigate('/content/library')}>
                      Ver na Biblioteca
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
