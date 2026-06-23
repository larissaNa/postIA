import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useContentLibrary } from '@/viewmodels/useContentLibrary';
import { useBrands } from '@/viewmodels/useBrands';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Input } from '@/shared/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import type { Post, PostStatus, Platform, ContentType } from '@/models/types';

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
// Filter Bar
// ============================================================

interface FilterBarProps {
  brands: { id: string; name: string }[];
  filters: {
    brandId?: string;
    platform?: Platform;
    contentType?: ContentType;
    status?: PostStatus;
    dateFrom?: string;
    dateTo?: string;
  };
  onFiltersChange: (filters: FilterBarProps['filters']) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

function FilterBar({ brands, filters, onFiltersChange, searchQuery, onSearchChange }: FilterBarProps) {
  return (
    <div className="space-y-4">
      {/* Search */}
      <Input
        type="text"
        placeholder="Buscar por título, legenda ou hashtags..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        aria-label="Buscar posts"
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={filters.brandId ?? ''}
          onChange={(e) => onFiltersChange({ ...filters, brandId: e.target.value || undefined })}
          aria-label="Filtrar por marca"
        >
          <option value="">Todas as marcas</option>
          {brands.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </select>

        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={filters.platform ?? ''}
          onChange={(e) => onFiltersChange({ ...filters, platform: (e.target.value || undefined) as Platform | undefined })}
          aria-label="Filtrar por plataforma"
        >
          <option value="">Todas as plataformas</option>
          {(Object.keys(platformLabels) as Platform[]).map((p) => (
            <option key={p} value={p}>
              {platformLabels[p]}
            </option>
          ))}
        </select>

        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={filters.contentType ?? ''}
          onChange={(e) => onFiltersChange({ ...filters, contentType: (e.target.value || undefined) as ContentType | undefined })}
          aria-label="Filtrar por tipo de conteúdo"
        >
          <option value="">Todos os tipos</option>
          {(Object.keys(contentTypeLabels) as ContentType[]).map((ct) => (
            <option key={ct} value={ct}>
              {contentTypeLabels[ct]}
            </option>
          ))}
        </select>

        <select
          className="rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
          value={filters.status ?? ''}
          onChange={(e) => onFiltersChange({ ...filters, status: (e.target.value || undefined) as PostStatus | undefined })}
          aria-label="Filtrar por status"
        >
          <option value="">Todos os status</option>
          {(Object.keys(statusLabels) as PostStatus[]).map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>

        <Input
          type="date"
          className="w-auto"
          value={filters.dateFrom ?? ''}
          onChange={(e) => onFiltersChange({ ...filters, dateFrom: e.target.value || undefined })}
          aria-label="Data inicial"
        />

        <Input
          type="date"
          className="w-auto"
          value={filters.dateTo ?? ''}
          onChange={(e) => onFiltersChange({ ...filters, dateTo: e.target.value || undefined })}
          aria-label="Data final"
        />
      </div>
    </div>
  );
}

// ============================================================
// Post Card
// ============================================================

interface PostCardProps {
  post: Post;
  onStatusChange: (id: string, status: PostStatus) => void;
  onDelete: (post: Post) => void;
}

function PostCard({ post, onStatusChange, onDelete }: PostCardProps) {
  return (
    <Card className="flex flex-col">
      <CardContent className="flex flex-col flex-1 p-4 space-y-3">
        {/* Title */}
        <Link to={`/content/${post.id}`} className="hover:underline">
          <h3 className="font-semibold text-sm line-clamp-2">{post.title}</h3>
        </Link>

        {/* Badges */}
        <div className="flex flex-wrap gap-1.5">
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${platformColors[post.platform]}`}>
            {platformLabels[post.platform]}
          </span>
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[post.status]}`}>
            {statusLabels[post.status]}
          </span>
        </div>

        {/* Content type */}
        <p className="text-xs text-muted-foreground">
          {contentTypeLabels[post.contentType]}
        </p>

        {/* Date */}
        <p className="text-xs text-muted-foreground">
          {new Date(post.createdAt).toLocaleDateString('pt-BR')}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-auto pt-2">
          <select
            className="flex-1 rounded-md border border-input bg-background px-2 py-1 text-xs ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
            value={post.status}
            onChange={(e) => onStatusChange(post.id, e.target.value as PostStatus)}
            aria-label={`Alterar status de ${post.title}`}
          >
            {(Object.keys(statusLabels) as PostStatus[]).map((s) => (
              <option key={s} value={s}>
                {statusLabels[s]}
              </option>
            ))}
          </select>
          <Button
            variant="destructive"
            size="sm"
            className="text-xs"
            onClick={() => onDelete(post)}
          >
            Excluir
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Pagination
// ============================================================

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function PaginationControls({ currentPage, totalPages, onPageChange }: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const maxVisible = 5;
  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  const end = Math.min(totalPages, start + maxVisible - 1);
  start = Math.max(1, end - maxVisible + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <nav className="flex items-center justify-center gap-1" aria-label="Paginação">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
      >
        Anterior
      </Button>

      {pages.map((page) => (
        <Button
          key={page}
          variant={page === currentPage ? 'default' : 'outline'}
          size="sm"
          onClick={() => onPageChange(page)}
          aria-current={page === currentPage ? 'page' : undefined}
        >
          {page}
        </Button>
      ))}

      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
      >
        Próxima
      </Button>
    </nav>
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
          Nenhum post encontrado com os filtros atuais.
        </p>
        <p className="text-sm text-muted-foreground text-center mt-2">
          Tente ajustar os filtros ou o termo de busca para encontrar resultados.
        </p>
      </CardContent>
    </Card>
  );
}

// ============================================================
// ContentLibraryPage
// ============================================================

export function ContentLibraryPage() {
  const {
    posts,
    totalPages,
    currentPage,
    isLoading,
    filters,
    setFilters,
    setPage,
    searchPosts,
    updatePostStatus,
    deletePost,
    error,
  } = useContentLibrary();

  const { brands } = useBrands();

  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const handleSearchChange = (query: string) => {
    setSearchInput(query);
    searchPosts(query);
  };

  const handleStatusChange = async (id: string, status: PostStatus) => {
    await updatePostStatus(id, status);
  };

  const handleDeleteConfirm = async () => {
    if (!postToDelete) return;
    setIsDeleting(true);
    try {
      await deletePost(postToDelete.id);
      setPostToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Biblioteca de Conteúdos</h1>
      </div>

      {/* Filters */}
      <FilterBar
        brands={brands}
        filters={filters}
        onFiltersChange={setFilters}
        searchQuery={searchInput}
        onSearchChange={handleSearchChange}
      />

      {/* Error */}
      {error && (
        <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">
          {error.message || 'Ocorreu um erro ao carregar os conteúdos.'}
        </div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[30vh]">
          <p className="text-muted-foreground">Carregando conteúdos...</p>
        </div>
      ) : posts.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Posts Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onStatusChange={handleStatusChange}
                onDelete={setPostToDelete}
              />
            ))}
          </div>

          {/* Pagination */}
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!postToDelete} onOpenChange={(open) => !open && setPostToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir o post{' '}
              <strong>{postToDelete?.title}</strong>? Esta ação é irreversível e
              removerá também quaisquer eventos do calendário associados.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPostToDelete(null)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
