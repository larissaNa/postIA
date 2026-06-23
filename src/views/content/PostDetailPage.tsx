import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { postRepository } from '@/repositories/post.repository';
import { usePostVersions } from '@/viewmodels/usePostVersions';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';
import type { Post, PostVersion, Platform, ContentType, PostStatus } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const platformLabels: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  twitter: 'Twitter/X',
};

const contentTypeLabels: Record<ContentType, string> = {
  educativo: 'Educativo',
  venda: 'Venda',
  storytelling: 'Storytelling',
  autoridade: 'Autoridade',
  engajamento: 'Engajamento',
};

const statusLabels: Record<PostStatus, string> = {
  draft: 'Rascunho',
  ready: 'Pronto',
  archived: 'Arquivado',
};

const statusColors: Record<PostStatus, string> = {
  draft: 'bg-yellow-100 text-yellow-800',
  ready: 'bg-green-100 text-green-800',
  archived: 'bg-gray-100 text-gray-800',
};

const platformColors: Record<Platform, string> = {
  instagram: 'bg-pink-100 text-pink-800',
  tiktok: 'bg-slate-100 text-slate-800',
  linkedin: 'bg-blue-100 text-blue-800',
  facebook: 'bg-indigo-100 text-indigo-800',
  twitter: 'bg-sky-100 text-sky-800',
};

// ============================================================
// Loading Skeleton
// ============================================================

function PostDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <Card>
        <CardContent className="space-y-4 p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// Version History Item
// ============================================================

function VersionItem({ version }: { version: PostVersion }) {
  return (
    <div className="border-b border-border pb-4 last:border-0 last:pb-0">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">Versão {version.versionNumber}</span>
        <span className="text-xs text-muted-foreground">
          {new Date(version.createdAt).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
      <p className="text-sm font-medium">{version.title}</p>
      <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{version.caption}</p>
      {version.cta && (
        <p className="text-xs text-muted-foreground mt-1">
          <span className="font-medium">CTA:</span> {version.cta}
        </p>
      )}
      {version.hashtags.length > 0 && (
        <p className="text-xs text-muted-foreground mt-1">
          {version.hashtags.map((h) => `#${h}`).join(' ')}
        </p>
      )}
    </div>
  );
}

// ============================================================
// Post Detail Content
// ============================================================

function PostDetailContent({ post }: { post: Post }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">{post.title}</CardTitle>
          <Link to={`/content/${post.id}`}>
            <Button variant="outline" size="sm">
              Editar
            </Button>
          </Link>
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${platformColors[post.platform]}`}>
            {platformLabels[post.platform]}
          </span>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[post.status]}`}>
            {statusLabels[post.status]}
          </span>
          <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
            {contentTypeLabels[post.contentType]}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Caption */}
        <div>
          <h3 className="text-sm font-medium mb-1">Legenda</h3>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{post.caption}</p>
        </div>

        {/* CTA */}
        {post.cta && (
          <div>
            <h3 className="text-sm font-medium mb-1">CTA</h3>
            <p className="text-sm text-muted-foreground">{post.cta}</p>
          </div>
        )}

        {/* Hashtags */}
        {post.hashtags.length > 0 && (
          <div>
            <h3 className="text-sm font-medium mb-1">Hashtags</h3>
            <div className="flex flex-wrap gap-1.5">
              {post.hashtags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Visual Suggestion */}
        {post.visualSuggestion && (
          <div>
            <h3 className="text-sm font-medium mb-1">Sugestão Visual</h3>
            <p className="text-sm text-muted-foreground">{post.visualSuggestion}</p>
          </div>
        )}

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
          <div>
            <h3 className="text-xs font-medium text-muted-foreground">Tópico</h3>
            <p className="text-sm">{post.topic}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium text-muted-foreground">Versão Atual</h3>
            <p className="text-sm">{post.currentVersion}</p>
          </div>
          <div>
            <h3 className="text-xs font-medium text-muted-foreground">Criado em</h3>
            <p className="text-sm">
              {new Date(post.createdAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-medium text-muted-foreground">Atualizado em</h3>
            <p className="text-sm">
              {new Date(post.updatedAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Version History Card
// ============================================================

function VersionHistoryCard({ postId }: { postId: string }) {
  const { versions, isLoading, error } = usePostVersions(postId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de Versões</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de Versões</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">Erro ao carregar histórico de versões.</p>
        </CardContent>
      </Card>
    );
  }

  if (versions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Histórico de Versões</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Nenhuma versão anterior encontrada.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Histórico de Versões</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {versions.map((version) => (
            <VersionItem key={version.id} version={version} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// PostDetailPage
// ============================================================

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();

  const {
    data: post,
    isLoading,
    error,
  } = useQuery<Post | null, Error>({
    queryKey: ['posts', id],
    queryFn: () => postRepository.findById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar para biblioteca
          </Button>
        </Link>
        <PostDetailSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar para biblioteca
          </Button>
        </Link>
        <div className="flex flex-col items-center justify-center min-h-[30vh] space-y-4">
          <p className="text-destructive">Erro ao carregar o post: {error.message}</p>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar para biblioteca
          </Button>
        </Link>
        <div className="flex flex-col items-center justify-center min-h-[30vh]">
          <p className="text-muted-foreground">Post não encontrado.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/content/library">
        <Button variant="outline" size="sm">
          ← Voltar para biblioteca
        </Button>
      </Link>

      <PostDetailContent post={post} />

      <VersionHistoryCard postId={post.id} />
    </div>
  );
}
