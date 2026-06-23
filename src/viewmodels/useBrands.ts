import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { brandRepository } from '../repositories/brand.repository';
import type { Brand, CreateBrandDTO, UpdateBrandDTO } from '../models/types';

const BRANDS_QUERY_KEY = ['brands'] as const;

export function useBrands() {
  const queryClient = useQueryClient();

  const {
    data: brands = [],
    isLoading,
    error,
  } = useQuery<Brand[], Error>({
    queryKey: BRANDS_QUERY_KEY,
    queryFn: () => brandRepository.findAllByUser(),
  });

  const createMutation = useMutation<Brand, Error, CreateBrandDTO>({
    mutationFn: async (data: CreateBrandDTO) => {
      const nameExists = await brandRepository.existsByName(data.name);
      if (nameExists) {
        throw new Error('Já existe uma marca com esse nome');
      }
      return brandRepository.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDS_QUERY_KEY });
    },
  });

  const updateMutation = useMutation<Brand, Error, { id: string; data: UpdateBrandDTO }>({
    mutationFn: async ({ id, data }) => {
      if (data.name !== undefined) {
        const nameExists = await brandRepository.existsByName(data.name, id);
        if (nameExists) {
          throw new Error('Já existe uma marca com esse nome');
        }
      }
      return brandRepository.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDS_QUERY_KEY });
    },
  });

  const deleteMutation = useMutation<void, Error, string>({
    mutationFn: (id: string) => brandRepository.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANDS_QUERY_KEY });
    },
  });

  const createBrand = async (data: CreateBrandDTO): Promise<Brand> => {
    return createMutation.mutateAsync(data);
  };

  const updateBrand = async (id: string, data: UpdateBrandDTO): Promise<Brand> => {
    return updateMutation.mutateAsync({ id, data });
  };

  const deleteBrand = async (id: string): Promise<void> => {
    return deleteMutation.mutateAsync(id);
  };

  return {
    brands,
    isLoading,
    createBrand,
    updateBrand,
    deleteBrand,
    error: error ?? createMutation.error ?? updateMutation.error ?? deleteMutation.error ?? null,
  };
}
