import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrands } from '@/viewmodels/useBrands';
import { useCarouselGeneration } from '@/viewmodels/useCarouselGeneration';
import { generateCarouselSchema, type GenerateCarouselInput } from '@/models/schemas/carousel.schema';
import type { Carousel } from '@/models/types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { carouselRepository } from '@/repositories/carousel.repository';

const SLIDE_LABELS = [
  { position: 1, label: 'Gancho', description: 'Hook para capturar atenção' },
  { position: 2, label: 'Problema', description: 'Contextualização do problema' },
  { position: 3, label: 'Erro Comum', description: 'Erro que o público comete' },
  { position: 4, label: 'Solução', description: 'Resolução proposta' },
  { position: 5, label: 'CTA', description: 'Chamada para ação' },
] as const;

export function CarouselGenerationPage() {
  const { brands, isLoading: isLoadingBrands } = useBrands();
  const { generateCarousel, isGenerating, error: generationError } = useCarouselGeneration();

  const [generatedCarousel, setGeneratedCarousel] = useState<Carousel | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<GenerateCarouselInput>({
    resolver: zodResolver(generateCarouselSchema),
    defaultValues: {
      brandId: '',
      theme: '',
    },
  });

  const onSubmit = async (data: GenerateCarouselInput) => {
    try {
      await generateCarousel(data);
      // Buscar o carrossel mais recente da marca após geração
      const carousels = await carouselRepository.findAllByBrand(data.brandId);
      if (carousels.length > 0) {
        // O mais recente está no topo (ordenado por created_at desc)
        setGeneratedCarousel(carousels[0]);
      }
    } catch {
      // Error is managed by useCarouselGeneration hook
    }
  };

  const handleRetry = () => {
    handleSubmit(onSubmit)();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gerar Carrossel</h1>
        <p className="text-muted-foreground mt-1">
          Informe a marca e o tema para gerar um carrossel de 5 slides com estrutura narrativa.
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

            {/* Theme Input */}
            <div className="space-y-2">
              <Label htmlFor="theme">Tema</Label>
              <Input
                id="theme"
                placeholder="Sobre o que será o carrossel? (3 a 500 caracteres)"
                {...register('theme')}
                aria-invalid={!!errors.theme}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {getValues('theme')?.length || 0}/500 caracteres (mínimo 3)
              </p>
              {errors.theme && (
                <p className="text-sm text-destructive">{errors.theme.message}</p>
              )}
            </div>

            <div className="pt-4">
              <Button type="submit" disabled={isGenerating}>
                {isGenerating ? 'Gerando...' : 'Gerar Carrossel'}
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
            <p className="text-muted-foreground">Gerando carrossel com IA...</p>
            <p className="text-xs text-muted-foreground mt-1">
              Criando 5 slides com estrutura narrativa
            </p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {generationError && !isGenerating && (
        <Card className="border-destructive">
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4">
              <p className="text-destructive text-center">
                {generationError.message || 'Ocorreu um erro ao gerar o carrossel.'}
              </p>
              <Button variant="outline" onClick={handleRetry}>
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generated Carousel Result */}
      {generatedCarousel && !isGenerating && (
        <Card>
          <CardHeader>
            <CardTitle>Carrossel Gerado</CardTitle>
            <p className="text-sm text-muted-foreground">
              Tema: {generatedCarousel.theme}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {generatedCarousel.slides.map((slide) => {
              const slideInfo = SLIDE_LABELS.find((s) => s.position === slide.position);
              return (
                <div
                  key={slide.position}
                  className="rounded-lg border p-4 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                      {slide.position}
                    </span>
                    <h3 className="font-semibold text-sm">
                      {slideInfo?.label ?? `Slide ${slide.position}`}
                    </h3>
                    {slideInfo && (
                      <span className="text-xs text-muted-foreground">
                        — {slideInfo.description}
                      </span>
                    )}
                  </div>
                  <div className="ml-8 space-y-1">
                    <p className="font-medium">{slide.title}</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {slide.body}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-4 border-t">
              <Button variant="outline" onClick={handleRetry} disabled={isGenerating}>
                Gerar Novo Carrossel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
