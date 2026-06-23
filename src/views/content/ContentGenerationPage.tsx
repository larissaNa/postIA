import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrands } from '@/viewmodels/useBrands';
import { useContentGeneration } from '@/viewmodels/useContentGeneration';
import { generatePostSchema, type GeneratePostInput } from '@/models/schemas/post.schema';
import type { Post } from '@/models/types';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { Textarea } from '@/shared/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

const PLATFORMS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter/X' },
] as const;

const CONTENT_TYPES = [
  { value: 'educativo', label: 'Educativo' },
  { value: 'venda', label: 'Venda' },
  { value: 'storytelling', label: 'Storytelling' },
  { value: 'autoridade', label: 'Autoridade' },
  { value: 'engajamento', label: 'Engajamento' },
] as const;

export function ContentGenerationPage() {
  const navigate = useNavigate();
  const { brands, isLoading: isLoadingBrands } = useBrands();
  const { generatePost, regeneratePost, isGenerating, error: generationError } = useContentGeneration();

  const [generatedPost, setGeneratedPost] = useState<Post | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedPost, setEditedPost] = useState<Partial<Post>>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GeneratePostInput>({
    resolver: zodResolver(generatePostSchema),
    defaultValues: {
      brandId: '',
      platform: undefined,
      contentType: undefined,
      topic: '',
    },
  });

  const onSubmit = async (data: GeneratePostInput) => {
    setSaveError(null);
    try {
      const post = await generatePost(data);
      setGeneratedPost(post);
      setIsEditing(false);
    } catch {
      // Error is managed by useContentGeneration hook
    }
  };

  const handleRegenerate = async () => {
    if (!generatedPost) return;
    setSaveError(null);
    try {
      const post = await regeneratePost(generatedPost.id);
      setGeneratedPost(post);
      setIsEditing(false);
    } catch {
      // Error is managed by useContentGeneration hook
    }
  };

  const handleRetry = () => {
    handleSubmit(onSubmit)();
  };

  const handleSave = () => {
    navigate('/content/library');
  };

  const handleEdit = () => {
    if (generatedPost) {
      setEditedPost({
        title: generatedPost.title,
        caption: generatedPost.caption,
        cta: generatedPost.cta,
        hashtags: generatedPost.hashtags,
        visualSuggestion: generatedPost.visualSuggestion,
      });
      setIsEditing(true);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedPost({});
  };

  const handleSaveEdit = async () => {
    if (!generatedPost) return;
    setSaveError(null);
    try {
      const { postRepository } = await import('@/repositories/post.repository');
      const updated = await postRepository.update(generatedPost.id, {
        title: editedPost.title,
        caption: editedPost.caption,
        cta: editedPost.cta,
        hashtags: editedPost.hashtags,
        visualSuggestion: editedPost.visualSuggestion,
      });
      setGeneratedPost(updated);
      setIsEditing(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar edição.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gerar Conteúdo</h1>
        <p className="text-muted-foreground mt-1">
          Preencha os campos abaixo para gerar um post com inteligência artificial.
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

            {/* Platform Select */}
            <div className="space-y-2">
              <Label htmlFor="platform">Plataforma</Label>
              <select
                id="platform"
                {...register('platform')}
                aria-invalid={!!errors.platform}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecione a plataforma</option>
                {PLATFORMS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
              {errors.platform && (
                <p className="text-sm text-destructive">{errors.platform.message}</p>
              )}
            </div>

            {/* Content Type Select */}
            <div className="space-y-2">
              <Label htmlFor="contentType">Tipo de Conteúdo</Label>
              <select
                id="contentType"
                {...register('contentType')}
                aria-invalid={!!errors.contentType}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecione o tipo de conteúdo</option>
                {CONTENT_TYPES.map((ct) => (
                  <option key={ct.value} value={ct.value}>
                    {ct.label}
                  </option>
                ))}
              </select>
              {errors.contentType && (
                <p className="text-sm text-destructive">{errors.contentType.message}</p>
              )}
            </div>

            {/* Topic Input */}
            <div className="space-y-2">
              <Label htmlFor="topic">Tópico</Label>
              <Input
                id="topic"
                placeholder="Sobre o que será o conteúdo? (máx. 500 caracteres)"
                {...register('topic')}
                aria-invalid={!!errors.topic}
              />
              {errors.topic && (
                <p className="text-sm text-destructive">{errors.topic.message}</p>
              )}
            </div>

            <div className="pt-4">
              <Button type="submit" disabled={isGenerating}>
                {isGenerating ? 'Gerando...' : 'Gerar Conteúdo'}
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
            <p className="text-muted-foreground">Gerando conteúdo com IA...</p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {generationError && !isGenerating && (
        <Card className="border-destructive">
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4">
              <p className="text-destructive text-center">
                {generationError.message || 'Ocorreu um erro ao gerar o conteúdo.'}
              </p>
              <Button variant="outline" onClick={handleRetry}>
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Save Edit Error */}
      {saveError && (
        <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
          {saveError}
        </div>
      )}

      {/* Generated Content Result */}
      {generatedPost && !isGenerating && (
        <Card>
          <CardHeader>
            <CardTitle>Conteúdo Gerado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {isEditing ? (
              /* Inline Editing Mode */
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-title">Título</Label>
                  <Input
                    id="edit-title"
                    value={editedPost.title ?? ''}
                    onChange={(e) => setEditedPost((prev) => ({ ...prev, title: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-caption">Legenda</Label>
                  <Textarea
                    id="edit-caption"
                    rows={6}
                    value={editedPost.caption ?? ''}
                    onChange={(e) => setEditedPost((prev) => ({ ...prev, caption: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-cta">CTA (Call to Action)</Label>
                  <Input
                    id="edit-cta"
                    value={editedPost.cta ?? ''}
                    onChange={(e) => setEditedPost((prev) => ({ ...prev, cta: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-hashtags">Hashtags (separadas por vírgula)</Label>
                  <Input
                    id="edit-hashtags"
                    value={(editedPost.hashtags ?? []).join(', ')}
                    onChange={(e) =>
                      setEditedPost((prev) => ({
                        ...prev,
                        hashtags: e.target.value.split(',').map((h) => h.trim()).filter(Boolean),
                      }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-visual">Sugestão Visual</Label>
                  <Textarea
                    id="edit-visual"
                    rows={3}
                    value={editedPost.visualSuggestion ?? ''}
                    onChange={(e) =>
                      setEditedPost((prev) => ({ ...prev, visualSuggestion: e.target.value }))
                    }
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button onClick={handleSaveEdit}>Salvar Edição</Button>
                  <Button variant="outline" onClick={handleCancelEdit}>
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              /* Display Mode */
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Título</h3>
                  <p className="text-lg font-semibold mt-1">{generatedPost.title}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Legenda</h3>
                  <p className="mt-1 whitespace-pre-wrap">{generatedPost.caption}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">CTA (Call to Action)</h3>
                  <p className="mt-1">{generatedPost.cta}</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Hashtags</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {generatedPost.hashtags.map((hashtag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                      >
                        {hashtag.startsWith('#') ? hashtag : `#${hashtag}`}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Sugestão Visual</h3>
                  <p className="mt-1 text-sm italic">{generatedPost.visualSuggestion}</p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 pt-4 border-t">
                  <Button onClick={handleSave}>Salvar e ir para Biblioteca</Button>
                  <Button variant="outline" onClick={handleRegenerate} disabled={isGenerating}>
                    Regenerar
                  </Button>
                  <Button variant="outline" onClick={handleEdit}>
                    Editar
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
