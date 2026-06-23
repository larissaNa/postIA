import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrands } from '@/viewmodels/useBrands';
import { useIdeaBank } from '@/viewmodels/useIdeaBank';
import { generateIdeaBankSchema, type GenerateIdeaBankInput } from '@/models/schemas/idea-bank.schema';
import type { ContentType, IdeaItem } from '@/models/types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

const PERIOD_OPTIONS = [
  { value: 7, label: '7 dias' },
  { value: 15, label: '15 dias' },
  { value: 30, label: '30 dias' },
] as const;

const CATEGORIES: { value: ContentType; label: string }[] = [
  { value: 'educativo', label: 'Educativo' },
  { value: 'venda', label: 'Venda' },
  { value: 'storytelling', label: 'Storytelling' },
  { value: 'autoridade', label: 'Autoridade' },
  { value: 'engajamento', label: 'Engajamento' },
];

export function IdeaBankPage() {
  const { brands, isLoading: isLoadingBrands } = useBrands();
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<ContentType | null>(null);

  const {
    ideaBanks,
    isLoading,
    isGenerating,
    generateIdeaBank,
    filterByCategory,
    error: hookError,
  } = useIdeaBank(selectedBrandId || undefined);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<GenerateIdeaBankInput>({
    resolver: zodResolver(generateIdeaBankSchema),
    defaultValues: {
      brandId: '',
      periodDays: 7,
      quantity: 10,
    },
  });

  const watchedPeriod = watch('periodDays');

  const onSubmit = async (data: GenerateIdeaBankInput) => {
    try {
      await generateIdeaBank(data);
    } catch {
      // Error is managed by useIdeaBank hook
    }
  };

  const handleBrandChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const brandId = e.target.value;
    setSelectedBrandId(brandId);
    setValue('brandId', brandId);
  };

  const handlePeriodChange = (value: 7 | 15 | 30) => {
    setValue('periodDays', value);
  };

  // Get all ideas from all banks or filter by category
  const displayedIdeas: IdeaItem[] = categoryFilter
    ? filterByCategory(categoryFilter)
    : ideaBanks.flatMap((bank) => bank.ideas);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Banco de Ideias</h1>
        <p className="text-muted-foreground mt-1">
          Gere um banco de ideias de conteúdo para sua marca com quantidade e período personalizáveis.
        </p>
      </div>

      {/* Generation Form */}
      <Card>
        <CardHeader>
          <CardTitle>Parâmetros de Geração</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Brand Select */}
            <div className="space-y-2">
              <Label htmlFor="brandId">Marca</Label>
              <select
                id="brandId"
                {...register('brandId')}
                onChange={handleBrandChange}
                aria-invalid={!!errors.brandId}
                disabled={isLoadingBrands}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecione uma marca</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
              {errors.brandId && (
                <p className="text-sm text-destructive">{errors.brandId.message}</p>
              )}
            </div>

            {/* Period Selection (Radio-like buttons) */}
            <div className="space-y-2">
              <Label>Período</Label>
              <div className="flex gap-3">
                {PERIOD_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handlePeriodChange(option.value)}
                    className={`px-4 py-2 rounded-md border text-sm font-medium transition-colors ${
                      watchedPeriod === option.value
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-foreground border-input hover:bg-accent hover:text-accent-foreground'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {errors.periodDays && (
                <p className="text-sm text-destructive">{errors.periodDays.message}</p>
              )}
            </div>

            {/* Quantity Input */}
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantidade de ideias (10-50)</Label>
              <Input
                id="quantity"
                type="number"
                min={10}
                max={50}
                {...register('quantity', { valueAsNumber: true })}
                aria-invalid={!!errors.quantity}
              />
              {errors.quantity && (
                <p className="text-sm text-destructive">{errors.quantity.message}</p>
              )}
            </div>

            <div className="pt-4">
              <Button type="submit" disabled={isGenerating}>
                {isGenerating ? 'Gerando...' : 'Gerar Banco de Ideias'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isGenerating && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4" />
            <p className="text-muted-foreground">Gerando banco de ideias com IA...</p>
            <p className="text-sm text-muted-foreground mt-2">
              Este processo pode demorar mais que o normal devido à quantidade de ideias.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {hookError && !isGenerating && (
        <Card className="border-destructive">
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4">
              <p className="text-destructive text-center">
                {hookError.message || 'Ocorreu um erro ao gerar o banco de ideias.'}
              </p>
              <Button variant="outline" onClick={handleSubmit(onSubmit)}>
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading existing idea banks */}
      {isLoading && !isGenerating && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3" />
            <p className="text-muted-foreground text-sm">Carregando bancos de ideias...</p>
          </CardContent>
        </Card>
      )}

      {/* Ideas List with Category Filter */}
      {!isLoading && !isGenerating && ideaBanks.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <CardTitle>
                Ideias Geradas ({displayedIdeas.length})
              </CardTitle>
              {/* Category Filter */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryFilter(null)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    categoryFilter === null
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-accent'
                  }`}
                >
                  Todas
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategoryFilter(cat.value)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      categoryFilter === cat.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-accent'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {displayedIdeas.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Nenhuma ideia encontrada para esta categoria.
              </p>
            ) : (
              <div className="space-y-3">
                {displayedIdeas.map((idea, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-lg border bg-card"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm">{idea.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {idea.description}
                        </p>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary shrink-0">
                        {idea.category}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Empty State - no brand selected or no banks */}
      {!isLoading && !isGenerating && selectedBrandId && ideaBanks.length === 0 && !hookError && (
        <Card>
          <CardContent className="py-8">
            <p className="text-muted-foreground text-center text-sm">
              Nenhum banco de ideias gerado para esta marca. Preencha o formulário acima para gerar.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
