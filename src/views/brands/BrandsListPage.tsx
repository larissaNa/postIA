import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBrands } from '@/viewmodels/useBrands';
import { Button } from '@/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog';
import type { Brand } from '@/models/types';

export function BrandsListPage() {
  const { brands, isLoading, deleteBrand } = useBrands();
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!brandToDelete) return;
    setIsDeleting(true);
    try {
      await deleteBrand(brandToDelete.id);
      setBrandToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Marcas</h1>
        </div>
        <div className="flex items-center justify-center min-h-[30vh]">
          <p className="text-muted-foreground">Carregando marcas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Marcas</h1>
        <Link to="/brands/new">
          <Button>Nova Marca</Button>
        </Link>
      </div>

      {brands.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground text-center">
              Você ainda não possui marcas cadastradas.
            </p>
            <Link to="/brands/new" className="mt-4">
              <Button variant="outline">Criar primeira marca</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {brands.map((brand) => (
            <Card key={brand.id}>
              <CardHeader>
                <CardTitle className="text-lg">{brand.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium">Nicho:</span> {brand.niche}
                </p>
                <p className="text-sm text-muted-foreground">
                  <span className="font-medium">Criada em:</span>{' '}
                  {new Date(brand.createdAt).toLocaleDateString('pt-BR')}
                </p>
                <div className="flex gap-2 pt-2">
                  <Link to={`/brands/${brand.id}/edit`}>
                    <Button variant="outline" size="sm">
                      Editar
                    </Button>
                  </Link>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setBrandToDelete(brand)}
                  >
                    Excluir
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Diálogo de confirmação de exclusão */}
      <Dialog open={!!brandToDelete} onOpenChange={(open) => !open && setBrandToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir a marca{' '}
              <strong>{brandToDelete?.name}</strong>? Esta ação é irreversível e
              removerá também todos os <strong>planos de conteúdo</strong>,{' '}
              <strong>posts</strong> e <strong>eventos do calendário</strong>{' '}
              associados a esta marca.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setBrandToDelete(null)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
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
