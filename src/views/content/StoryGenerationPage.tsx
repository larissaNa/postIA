import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrands } from '@/viewmodels/useBrands';
import { useStoryGeneration } from '@/viewmodels/useStoryGeneration';
import { generateStorySchema, type GenerateStoryInput } from '@/models/schemas/story.schema';
import type { StorySequence, StoryItem, StoryInteraction } from '@/models/types';
import { storyRepository } from '@/repositories/story.repository';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

/**
 * Página de geração de sequências de stories interativos.
 *
 * Formulário com brand selector, tema e quantidade (3-8).
 * Exibe indicador de loading durante geração.
 * Mostra stories gerados com interações (poll, question, CTA).
 * Permite retry em caso de erro.
 *
 * Validates: Requirements 2.1, 2.2, 2.7, 2.8, 2.10, 2.11, 2.12, 2.13
 */
export function StoryGenerationPage() {
  const { brands, isLoading: isLoadingBrands } = useBrands();
  const { generateStories, isGenerating, error: generationError } = useStoryGeneration();

  const [generatedSequence, setGeneratedSequence] = useState<StorySequence | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<GenerateStoryInput>({
    resolver: zodResolver(generateStorySchema),
    defaultValues: {
      brandId: '',
      theme: '',
      storyCount: 4,
    },
  });

  const onSubmit = async (data: GenerateStoryInput) => {
    try {
      await generateStories(data);
      // Buscar a última story gerada para a brand
      const sequences = await storyRepository.findAllByBrand(data.brandId);
      if (sequences.length > 0) {
        setGeneratedSequence(sequences[0]);
      }
    } catch {
      // Error is managed by useStoryGeneration hook
    }
  };

  const handleRetry = () => {
    handleSubmit(onSubmit)();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gerar Stories</h1>
        <p className="text-muted-foreground mt-1">
          Crie sequências de stories interativos com enquetes, perguntas e CTAs.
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
                placeholder="Sobre o que serão os stories? (máx. 500 caracteres)"
                {...register('theme')}
                aria-invalid={!!errors.theme}
                maxLength={500}
              />
              {errors.theme && (
                <p className="text-sm text-destructive">{errors.theme.message}</p>
              )}
            </div>

            {/* Story Count */}
            <div className="space-y-2">
              <Label htmlFor="storyCount">Quantidade de Stories (3 a 8)</Label>
              <Controller
                name="storyCount"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center gap-4">
                    <input
                      id="storyCount"
                      type="range"
                      min={3}
                      max={8}
                      step={1}
                      value={field.value}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      aria-invalid={!!errors.storyCount}
                    />
                    <span className="text-sm font-medium w-8 text-center tabular-nums">
                      {field.value}
                    </span>
                  </div>
                )}
              />
              {errors.storyCount && (
                <p className="text-sm text-destructive">{errors.storyCount.message}</p>
              )}
            </div>

            <div className="pt-4">
              <Button type="submit" disabled={isGenerating}>
                {isGenerating ? 'Gerando...' : 'Gerar Stories'}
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
            <p className="text-muted-foreground">Gerando stories com IA...</p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {generationError && !isGenerating && (
        <Card className="border-destructive">
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4">
              <p className="text-destructive text-center">
                {generationError.message || 'Ocorreu um erro ao gerar os stories.'}
              </p>
              <Button variant="outline" onClick={handleRetry}>
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generated Stories Result */}
      {generatedSequence && !isGenerating && (
        <Card>
          <CardHeader>
            <CardTitle>Stories Gerados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Sequência de {generatedSequence.storyCount} stories sobre &quot;{generatedSequence.theme}&quot;
            </p>

            <div className="space-y-4">
              {generatedSequence.stories.map((story: StoryItem) => (
                <StoryCard key={story.position} story={story} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** Renders a single story item card with its interaction element */
function StoryCard({ story }: { story: StoryItem }) {
  return (
    <div className="rounded-lg border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
          {story.position}
        </span>
        <span className="text-xs font-medium uppercase text-muted-foreground">
          Story {story.position}
        </span>
      </div>

      <p className="text-sm">{story.text}</p>

      <InteractionDisplay interaction={story.interaction} />
    </div>
  );
}

/** Renders the interaction element based on its type (poll, question, cta) */
function InteractionDisplay({ interaction }: { interaction: StoryInteraction }) {
  switch (interaction.type) {
    case 'poll':
      return (
        <div className="rounded-md bg-muted/50 p-3 space-y-2">
          <p className="text-xs font-medium uppercase text-muted-foreground">Enquete</p>
          <p className="text-sm font-medium">{interaction.question}</p>
          <div className="flex gap-2">
            {interaction.options.map((option, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
              >
                {option}
              </span>
            ))}
          </div>
        </div>
      );

    case 'question':
      return (
        <div className="rounded-md bg-muted/50 p-3 space-y-2">
          <p className="text-xs font-medium uppercase text-muted-foreground">Caixa de Perguntas</p>
          <p className="text-sm font-medium">{interaction.question}</p>
        </div>
      );

    case 'cta':
      return (
        <div className="rounded-md bg-muted/50 p-3 space-y-2">
          <p className="text-xs font-medium uppercase text-muted-foreground">CTA</p>
          <p className="text-sm font-medium">{interaction.text}</p>
          <span className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
            {interaction.buttonLabel}
          </span>
        </div>
      );

    default:
      return null;
  }
}
