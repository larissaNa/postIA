import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useBrands } from '@/viewmodels/useBrands';
import { brandSchema, type BrandInput } from '@/models/schemas/brand.schema';
import { brandRepository } from '@/repositories/brand.repository';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Textarea } from '@/shared/components/ui/textarea';
import { Label } from '@/shared/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

export function BrandFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { createBrand, updateBrand } = useBrands();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoadingBrand, setIsLoadingBrand] = useState(!!id);

  const isEditing = !!id;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BrandInput>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: '',
      niche: '',
      targetAudience: '',
      toneOfVoice: '',
      marketingGoals: '',
    },
  });

  useEffect(() => {
    if (id) {
      setIsLoadingBrand(true);
      brandRepository
        .findById(id)
        .then((brand) => {
          if (brand) {
            reset({
              name: brand.name,
              niche: brand.niche,
              targetAudience: brand.targetAudience,
              toneOfVoice: brand.toneOfVoice,
              marketingGoals: brand.marketingGoals,
            });
          } else {
            navigate('/brands');
          }
        })
        .catch(() => {
          navigate('/brands');
        })
        .finally(() => {
          setIsLoadingBrand(false);
        });
    }
  }, [id, reset, navigate]);

  const onSubmit = async (data: BrandInput) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (isEditing) {
        await updateBrand(id, data);
      } else {
        await createBrand(data);
      }
      navigate('/brands');
    } catch (error) {
      if (error instanceof Error) {
        setSubmitError(error.message);
      } else {
        setSubmitError('Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingBrand) {
    return (
      <div className="flex items-center justify-center min-h-[30vh]">
        <p className="text-muted-foreground">Carregando marca...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {isEditing ? 'Editar Marca' : 'Nova Marca'}
        </h1>
        <p className="text-muted-foreground mt-1">
          {isEditing
            ? 'Atualize as informações da sua marca.'
            : 'Preencha as informações para cadastrar uma nova marca.'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informações da Marca</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {submitError && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {submitError}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                placeholder="Nome da marca (2-100 caracteres)"
                {...register('name')}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="niche">Nicho</Label>
              <Input
                id="niche"
                placeholder="Nicho de atuação (2-150 caracteres)"
                {...register('niche')}
                aria-invalid={!!errors.niche}
              />
              {errors.niche && (
                <p className="text-sm text-destructive">{errors.niche.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="targetAudience">Público-alvo</Label>
              <Textarea
                id="targetAudience"
                placeholder="Descreva o público-alvo da marca (10-500 caracteres)"
                {...register('targetAudience')}
                aria-invalid={!!errors.targetAudience}
              />
              {errors.targetAudience && (
                <p className="text-sm text-destructive">
                  {errors.targetAudience.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="toneOfVoice">Tom de Voz</Label>
              <Textarea
                id="toneOfVoice"
                placeholder="Descreva o tom de voz da marca (2-300 caracteres)"
                {...register('toneOfVoice')}
                aria-invalid={!!errors.toneOfVoice}
              />
              {errors.toneOfVoice && (
                <p className="text-sm text-destructive">
                  {errors.toneOfVoice.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="marketingGoals">Objetivos de Marketing</Label>
              <Textarea
                id="marketingGoals"
                placeholder="Descreva os objetivos de marketing (10-1000 caracteres)"
                {...register('marketingGoals')}
                aria-invalid={!!errors.marketingGoals}
              />
              {errors.marketingGoals && (
                <p className="text-sm text-destructive">
                  {errors.marketingGoals.message}
                </p>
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
                    : 'Criar Marca'}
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
