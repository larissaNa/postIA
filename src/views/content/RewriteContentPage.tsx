import { useState, useMemo } from 'react';
import { useContentRewrite } from '@/viewmodels/useContentRewrite';
import { useContentLibrary } from '@/viewmodels/useContentLibrary';
import type { Post, PlatformV2 } from '@/models/types';
import { Button } from '@/shared/components/ui/button';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

const PLATFORMS: { value: PlatformV2; label: string }[] = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter/X' },
  { value: 'threads', label: 'Threads' },
];

/**
 * Página de reescrita de conteúdo entre plataformas.
 *
 * Permite selecionar um post existente e uma plataforma de destino diferente
 * da original, bloqueando a seleção da mesma plataforma.
 * Exibe indicador de loading durante a reescrita e o resultado com link para o original.
 *
 * Validates: Requirements 4.1, 4.2, 4.3, 4.10, 4.11, 4.13, 4.14, 4.15
 */
export function RewriteContentPage() {
  const { posts, isLoading: isLoadingPosts } = useContentLibrary();
  const { rewritePost, isRewriting, error: rewriteError } = useContentRewrite();

  const [selectedPostId, setSelectedPostId] = useState('');
  const [targetPlatform, setTargetPlatform] = useState<PlatformV2 | ''>('');
  const [rewrittenPost, setRewrittenPost] = useState<Post | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Find the selected post to get its platform
  const selectedPost = useMemo(
    () => posts.find((p) => p.id === selectedPostId) ?? null,
    [posts, selectedPostId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setRewrittenPost(null);

    if (!selectedPostId) {
      setValidationError('Selecione um post para reescrever.');
      return;
    }

    if (!targetPlatform) {
      setValidationError('Selecione a plataforma de destino.');
      return;
    }

    if (selectedPost && selectedPost.platform === targetPlatform) {
      setValidationError(
        'A plataforma de destino deve ser diferente da plataforma de origem.'
      );
      return;
    }

    try {
      await rewritePost(selectedPostId, targetPlatform as PlatformV2);
      // After successful rewrite, fetch the newly created post
      const { postRepository } = await import('@/repositories/post.repository');
      // The new post is the most recent one for this platform
      const result = await postRepository.findAll(
        { platform: targetPlatform as Post['platform'] },
        { page: 1, pageSize: 1 }
      );
      if (result.data.length > 0) {
        setRewrittenPost(result.data[0]);
      }
    } catch {
      // Error is managed by useContentRewrite hook
    }
  };

  const handleRetry = () => {
    handleSubmit(new Event('submit') as unknown as React.FormEvent);
  };

  const handlePostChange = (postId: string) => {
    setSelectedPostId(postId);
    setRewrittenPost(null);
    setValidationError(null);
    // Reset target platform if it matches the new post's platform
    const post = posts.find((p) => p.id === postId);
    if (post && post.platform === targetPlatform) {
      setTargetPlatform('');
    }
  };

  const handleTargetPlatformChange = (platform: string) => {
    setTargetPlatform(platform as PlatformV2 | '');
    setValidationError(null);
    setRewrittenPost(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reescrever Conteúdo</h1>
        <p className="text-muted-foreground mt-1">
          Transforme um post existente para outra plataforma, adaptando tom, formato e estrutura.
        </p>
      </div>

      {/* Rewrite Form */}
      <Card>
        <CardHeader>
          <CardTitle>Parâmetros de Reescrita</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Post Select */}
            <div className="space-y-2">
              <Label htmlFor="postId">Post Original</Label>
              <select
                id="postId"
                value={selectedPostId}
                onChange={(e) => handlePostChange(e.target.value)}
                disabled={isLoadingPosts}
                aria-invalid={!!validationError && !selectedPostId}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecione um post</option>
                {posts.map((post) => (
                  <option key={post.id} value={post.id}>
                    {post.title} ({getPlatformLabel(post.platform)})
                  </option>
                ))}
              </select>
              {selectedPost && (
                <p className="text-xs text-muted-foreground">
                  Plataforma de origem: <span className="font-medium">{getPlatformLabel(selectedPost.platform)}</span>
                </p>
              )}
            </div>

            {/* Target Platform Select */}
            <div className="space-y-2">
              <Label htmlFor="targetPlatform">Plataforma de Destino</Label>
              <select
                id="targetPlatform"
                value={targetPlatform}
                onChange={(e) => handleTargetPlatformChange(e.target.value)}
                aria-invalid={!!validationError && !targetPlatform}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecione a plataforma de destino</option>
                {PLATFORMS.map((p) => {
                  const isDisabled = selectedPost?.platform === p.value;
                  return (
                    <option key={p.value} value={p.value} disabled={isDisabled}>
                      {p.label}{isDisabled ? ' (plataforma de origem)' : ''}
                    </option>
                  );
                })}
              </select>
              {selectedPost && (
                <p className="text-xs text-muted-foreground">
                  A plataforma de destino deve ser diferente da plataforma de origem.
                </p>
              )}
            </div>

            {/* Validation Error */}
            {validationError && (
              <p className="text-sm text-destructive">{validationError}</p>
            )}

            <div className="pt-4">
              <Button type="submit" disabled={isRewriting || !selectedPostId || !targetPlatform}>
                {isRewriting ? 'Reescrevendo...' : 'Reescrever Conteúdo'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isRewriting && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4" />
            <p className="text-muted-foreground">Reescrevendo conteúdo para {getPlatformLabel(targetPlatform as PlatformV2)}...</p>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {rewriteError && !isRewriting && (
        <Card className="border-destructive">
          <CardContent className="py-6">
            <div className="flex flex-col items-center space-y-4">
              <p className="text-destructive text-center">
                {rewriteError.message || 'Ocorreu um erro ao reescrever o conteúdo.'}
              </p>
              <Button variant="outline" onClick={handleRetry}>
                Tentar Novamente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rewritten Content Result */}
      {rewrittenPost && !isRewriting && (
        <Card>
          <CardHeader>
            <CardTitle>Conteúdo Reescrito</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Link to original post */}
            <div className="rounded-md bg-muted/50 p-3">
              <p className="text-xs font-medium uppercase text-muted-foreground mb-1">
                Reescrito a partir de
              </p>
              <a
                href={`/content/posts/${selectedPostId}`}
                className="text-sm text-primary hover:underline font-medium"
              >
                {selectedPost?.title ?? 'Post original'}
              </a>
              <span className="text-xs text-muted-foreground ml-2">
                ({getPlatformLabel(selectedPost?.platform ?? 'instagram')})
              </span>
              <span className="text-xs text-muted-foreground ml-1">→</span>
              <span className="text-xs font-medium ml-1">
                {getPlatformLabel(rewrittenPost.platform)}
              </span>
            </div>

            {/* Title */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Título</h3>
              <p className="text-lg font-semibold mt-1">{rewrittenPost.title}</p>
            </div>

            {/* Caption */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Legenda</h3>
              <p className="mt-1 whitespace-pre-wrap">{rewrittenPost.caption}</p>
            </div>

            {/* CTA */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">CTA (Call to Action)</h3>
              <p className="mt-1">{rewrittenPost.cta}</p>
            </div>

            {/* Hashtags */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Hashtags</h3>
              <div className="flex flex-wrap gap-2 mt-1">
                {rewrittenPost.hashtags.map((hashtag, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                  >
                    {hashtag.startsWith('#') ? hashtag : `#${hashtag}`}
                  </span>
                ))}
              </div>
            </div>

            {/* Visual Suggestion */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Sugestão Visual</h3>
              <p className="mt-1 text-sm italic">{rewrittenPost.visualSuggestion}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/** Returns the display label for a platform value */
function getPlatformLabel(platform: string): string {
  const found = PLATFORMS.find((p) => p.value === platform);
  return found?.label ?? platform;
}
