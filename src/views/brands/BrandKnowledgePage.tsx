import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrandKnowledge } from '@/viewmodels/useBrandKnowledge';
import { brandKnowledgeSchema, type BrandKnowledgeInput } from '@/models/schemas/brand-knowledge.schema';
import { Button } from '@/shared/components/ui/button';
import { Textarea } from '@/shared/components/ui/textarea';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

export function BrandKnowledgePage() {
  const { brandId } = useParams<{ brandId: string }>();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    knowledge,
    isLoading,
    createKnowledge,
    updateKnowledge,
    error: hookError,
  } = useBrandKnowledge(brandId || '');

  const isEditing = !!knowledge;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BrandKnowledgeInput>({
    resolver: zodResolver(brandKnowledgeSchema),
    defaultValues: {
      brandId: brandId || '',
      description: '',
      differentials: '',
      products: '',
      services: '',
      faq: '',
      competitors: '',
      brandPersonality: '',
      forbiddenTerms: '',
      preferredTerms: '',
    },
  });

  // Redirect to edit mode when brand knowledge already exists
  useEffect(() => {
    if (knowledge) {
      reset({
        brandId: knowledge.brandId,
        description: knowledge.description,
        differentials: knowledge.differentials,
        products: knowledge.products,
        services: knowledge.services,
        faq: knowledge.faq,
        competitors: knowledge.competitors,
        brandPersonality: knowledge.brandPersonality,
        forbiddenTerms: knowledge.forbiddenTerms,
        preferredTerms: knowledge.preferredTerms,
      });
    }
  }, [knowledge, reset]);

  const onSubmit = async (data: BrandKnowledgeInput) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (isEditing) {
        const { brandId: _brandId, ...updateData } = data;
        await updateKnowledge(updateData);
      } else {
        await createKnowledge(data);
      }
      navigate(`/brands`);
    } catch (error) {
      if (error instanceof Error) {
        // If UNIQUE constraint error, knowledge is already loaded — stay on form in edit mode
        if (error.message.includes('já possui um registro de Brand Knowledge')) {
          setSubmitError('Esta marca já possui Brand Knowledge. Editando registro existente.');
          return;
        }
        setSubmitError(error.message);
      } else {
        setSubmitError('Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!brandId) {
    return (
      <div className="flex items-center justify-center min-h-[30vh]">
        <p className="text-muted-foreground">Marca não encontrada.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[30vh]">
        <p className="text-muted-foreground">Carregando conhecimento da marca...</p>
      </div>
    );
  }

  if (hookError && !knowledge) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="rounded-md bg-destructive/15 p-4 text-sm text-destructive">
          Erro ao carregar dados: {hookError.message}
        </div>
        <Button variant="outline" onClick={() => navigate('/brands')}>
          Voltar para Marcas
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {isEditing ? 'Editar Brand Knowledge' : 'Novo Brand Knowledge'}
        </h1>
        <p className="text-muted-foreground mt-1">
          {isEditing
            ? 'Atualize as informações de conhecimento da sua marca.'
            : 'Preencha as informações detalhadas sobre sua marca para melhorar a geração de conteúdo.'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Conhecimento da Marca</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {submitError && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {submitError}
              </div>
            )}

            <input type="hidden" {...register('brandId')} />

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                placeholder="Descreva sua marca em detalhes (10-2000 caracteres)"
                {...register('description')}
                aria-invalid={!!errors.description}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="differentials">Diferenciais</Label>
              <Textarea
                id="differentials"
                placeholder="O que torna sua marca única? (10-1000 caracteres)"
                {...register('differentials')}
                aria-invalid={!!errors.differentials}
              />
              {errors.differentials && (
                <p className="text-sm text-destructive">{errors.differentials.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="products">Produtos</Label>
              <Textarea
                id="products"
                placeholder="Liste os principais produtos da marca (10-1000 caracteres)"
                {...register('products')}
                aria-invalid={!!errors.products}
              />
              {errors.products && (
                <p className="text-sm text-destructive">{errors.products.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="services">Serviços</Label>
              <Textarea
                id="services"
                placeholder="Liste os principais serviços da marca (10-1000 caracteres)"
                {...register('services')}
                aria-invalid={!!errors.services}
              />
              {errors.services && (
                <p className="text-sm text-destructive">{errors.services.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="faq">FAQ</Label>
              <Textarea
                id="faq"
                placeholder="Perguntas frequentes sobre a marca (10-2000 caracteres)"
                {...register('faq')}
                aria-invalid={!!errors.faq}
              />
              {errors.faq && (
                <p className="text-sm text-destructive">{errors.faq.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="competitors">Concorrentes</Label>
              <Textarea
                id="competitors"
                placeholder="Principais concorrentes da marca (10-1000 caracteres)"
                {...register('competitors')}
                aria-invalid={!!errors.competitors}
              />
              {errors.competitors && (
                <p className="text-sm text-destructive">{errors.competitors.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="brandPersonality">Personalidade da Marca</Label>
              <Textarea
                id="brandPersonality"
                placeholder="Descreva a personalidade e tom de voz da marca (10-1000 caracteres)"
                {...register('brandPersonality')}
                aria-invalid={!!errors.brandPersonality}
              />
              {errors.brandPersonality && (
                <p className="text-sm text-destructive">{errors.brandPersonality.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="forbiddenTerms">Termos Proibidos</Label>
              <Textarea
                id="forbiddenTerms"
                placeholder="Termos que não devem ser usados, separados por vírgula (3-1000 caracteres)"
                {...register('forbiddenTerms')}
                aria-invalid={!!errors.forbiddenTerms}
              />
              {errors.forbiddenTerms && (
                <p className="text-sm text-destructive">{errors.forbiddenTerms.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredTerms">Termos Preferidos</Label>
              <Textarea
                id="preferredTerms"
                placeholder="Termos que devem ser priorizados, separados por vírgula (3-1000 caracteres)"
                {...register('preferredTerms')}
                aria-invalid={!!errors.preferredTerms}
              />
              {errors.preferredTerms && (
                <p className="text-sm text-destructive">{errors.preferredTerms.message}</p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? isEditing
                    ? 'Salvando...'
                    : 'Criando...'
                  : isEditing
                    ? 'Salvar Alterações'
                    : 'Criar Brand Knowledge'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/brands')}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
