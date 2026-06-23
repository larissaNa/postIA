import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useContentVersions } from '@/viewmodels/useContentVersions';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Skeleton } from '@/shared/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import type { ContentVersion, ContentEntityType, VersionAction } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const actionLabels: Record<VersionAction, string> = {
  generated: 'Gerado',
  edited: 'Editado',
  rewritten: 'Reescrito',
  regenerated: 'Regenerado',
};

const actionColors: Record<VersionAction, string> = {
  generated: 'bg-green-100 text-green-800',
  edited: 'bg-blue-100 text-blue-800',
  rewritten: 'bg-purple-100 text-purple-800',
  regenerated: 'bg-orange-100 text-orange-800',
};

const contentTypeLabels: Record<ContentEntityType, string> = {
  post: 'Post',
  carousel: 'Carrossel',
  story: 'Story',
  idea: 'Ideia',
};

// ============================================================
// Loading Skeleton
// ============================================================

function VersionHistorySkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
              <Skeleton className="h-9 w-24" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============================================================
// Version Item
// ============================================================

interface VersionItemProps {
  version: ContentVersion;
  isLatest: boolean;
  onRestore: (version: ContentVersion) => void;
  isRestoring: boolean;
}

function VersionItem({ version, isLatest, onRestore, isRestoring }: VersionItemProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                Versão {version.versionNumber}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${actionColors[version.action]}`}
              >
                {actionLabels[version.action]}
              </span>
              {isLatest && (
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                  Atual
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {new Date(version.createdAt).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          {!isLatest && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onRestore(version)}
              disabled={isRestoring}
            >
              Restaurar
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Restore Confirmation Dialog
// ============================================================

interface RestoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: ContentVersion | null;
  onConfirm: () => void;
  isRestoring: boolean;
}

function RestoreDialog({ open, onOpenChange, version, onConfirm, isRestoring }: RestoreDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restaurar versão</DialogTitle>
          <DialogDescription>
            O conteúdo atual será substituído pelos dados da versão {version?.versionNumber}.
            Esta ação criará uma nova versão no histórico.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isRestoring}
          >
            Cancelar
          </Button>
          <Button
            onClick={onConfirm}
            disabled={isRestoring}
          >
            {isRestoring ? 'Restaurando...' : 'Confirmar restauração'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// ContentVersionHistoryPage
// ============================================================

export function ContentVersionHistoryPage() {
  const { contentType, contentId } = useParams<{
    contentType: ContentEntityType;
    contentId: string;
  }>();

  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<ContentVersion | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreSuccess, setRestoreSuccess] = useState(false);

  const { versions, isLoading, restoreVersion, error } = useContentVersions(
    contentType as ContentEntityType,
    contentId || ''
  );

  // ---- Handlers ----

  function handleRestoreClick(version: ContentVersion) {
    setSelectedVersion(version);
    setRestoreDialogOpen(true);
    setRestoreSuccess(false);
  }

  async function handleConfirmRestore() {
    if (!selectedVersion) return;

    setIsRestoring(true);
    try {
      await restoreVersion(selectedVersion.id);
      setRestoreSuccess(true);
      setRestoreDialogOpen(false);
    } catch {
      // Error is handled by the hook and displayed via the error state
    } finally {
      setIsRestoring(false);
      setSelectedVersion(null);
    }
  }

  // ---- Validation ----

  if (!contentType || !contentId) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar
          </Button>
        </Link>
        <div className="flex flex-col items-center justify-center min-h-[30vh]">
          <p className="text-muted-foreground">Parâmetros inválidos. Tipo de conteúdo e ID são obrigatórios.</p>
        </div>
      </div>
    );
  }

  // ---- Loading ----

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">
            Histórico de Versões — {contentTypeLabels[contentType as ContentEntityType]}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Carregando versões...
          </p>
        </div>
        <VersionHistorySkeleton />
      </div>
    );
  }

  // ---- Error ----

  if (error) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar
          </Button>
        </Link>
        <div className="flex flex-col items-center justify-center min-h-[30vh] space-y-4">
          <p className="text-destructive">
            Erro ao carregar histórico de versões: {error.message}
          </p>
          <Button variant="outline" onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  // ---- Empty ----

  if (versions.length === 0) {
    return (
      <div className="space-y-6">
        <Link to="/content/library">
          <Button variant="outline" size="sm">
            ← Voltar
          </Button>
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>
              Histórico de Versões — {contentTypeLabels[contentType as ContentEntityType]}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhuma versão encontrada para este conteúdo.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ---- Main Content ----

  return (
    <div className="space-y-6">
      <Link to="/content/library">
        <Button variant="outline" size="sm">
          ← Voltar
        </Button>
      </Link>

      <div>
        <h1 className="text-2xl font-bold">
          Histórico de Versões — {contentTypeLabels[contentType as ContentEntityType]}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {versions.length} {versions.length === 1 ? 'versão' : 'versões'} registradas
        </p>
      </div>

      {/* Success message */}
      {restoreSuccess && (
        <div className="rounded-md bg-green-50 border border-green-200 p-4">
          <p className="text-sm text-green-800">
            Versão restaurada com sucesso. O conteúdo foi atualizado.
          </p>
        </div>
      )}

      {/* Error message from restore operation */}
      {restoreSuccess === false && selectedVersion === null && error && (
        <div className="rounded-md bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-destructive">
            Erro no versionamento. Os dados do conteúdo foram mantidos inalterados.
          </p>
        </div>
      )}

      {/* Version list */}
      <div className="space-y-3">
        {versions.map((version, index) => (
          <VersionItem
            key={version.id}
            version={version}
            isLatest={index === 0}
            onRestore={handleRestoreClick}
            isRestoring={isRestoring}
          />
        ))}
      </div>

      {/* Restore confirmation dialog (Req 7.10) */}
      <RestoreDialog
        open={restoreDialogOpen}
        onOpenChange={setRestoreDialogOpen}
        version={selectedVersion}
        onConfirm={handleConfirmRestore}
        isRestoring={isRestoring}
      />
    </div>
  );
}
