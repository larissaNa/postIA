import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import type { Brand, CreateBrandDTO, UpdateBrandDTO } from '../../../src/models/types';

// Mock the brand repository
vi.mock('../../../src/repositories/brand.repository', () => ({
  brandRepository: {
    findAllByUser: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    existsByName: vi.fn(),
  },
}));

import { brandRepository } from '../../../src/repositories/brand.repository';
import { useBrands } from '../../../src/viewmodels/useBrands';

const mockBrandRepository = vi.mocked(brandRepository);

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
};

const makeBrand = (overrides: Partial<Brand> = {}): Brand => ({
  id: 'brand-1',
  userId: 'user-1',
  name: 'Minha Marca',
  niche: 'Tecnologia',
  targetAudience: 'Desenvolvedores brasileiros',
  toneOfVoice: 'Profissional e amigável',
  marketingGoals: 'Aumentar visibilidade da marca no mercado tech',
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-01-15T10:00:00Z',
  ...overrides,
});

describe('useBrands', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch brands list on mount', async () => {
    const brands = [makeBrand(), makeBrand({ id: 'brand-2', name: 'Outra Marca' })];
    mockBrandRepository.findAllByUser.mockResolvedValue(brands);

    const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.brands).toEqual(brands);
    expect(result.current.error).toBeNull();
  });

  it('should return empty array when no brands exist', async () => {
    mockBrandRepository.findAllByUser.mockResolvedValue([]);

    const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.brands).toEqual([]);
  });

  it('should expose error when fetching brands fails', async () => {
    mockBrandRepository.findAllByUser.mockRejectedValue(new Error('Erro ao listar marcas'));

    const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Erro ao listar marcas');
  });

  describe('createBrand', () => {
    it('should create a brand when name is unique', async () => {
      const newBrand = makeBrand({ id: 'brand-new' });
      mockBrandRepository.findAllByUser.mockResolvedValue([]);
      mockBrandRepository.existsByName.mockResolvedValue(false);
      mockBrandRepository.create.mockResolvedValue(newBrand);

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const dto: CreateBrandDTO = {
        name: 'Minha Marca',
        niche: 'Tecnologia',
        targetAudience: 'Desenvolvedores brasileiros',
        toneOfVoice: 'Profissional e amigável',
        marketingGoals: 'Aumentar visibilidade da marca no mercado tech',
      };

      let createdBrand: Brand | undefined;
      await act(async () => {
        createdBrand = await result.current.createBrand(dto);
      });

      expect(createdBrand).toEqual(newBrand);
      expect(mockBrandRepository.existsByName).toHaveBeenCalledWith('Minha Marca');
      expect(mockBrandRepository.create).toHaveBeenCalledWith(dto);
    });

    it('should throw error when brand name already exists', async () => {
      mockBrandRepository.findAllByUser.mockResolvedValue([]);
      mockBrandRepository.existsByName.mockResolvedValue(true);

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const dto: CreateBrandDTO = {
        name: 'Marca Existente',
        niche: 'Tecnologia',
        targetAudience: 'Desenvolvedores brasileiros',
        toneOfVoice: 'Profissional',
        marketingGoals: 'Aumentar visibilidade da marca',
      };

      await expect(
        act(async () => {
          await result.current.createBrand(dto);
        })
      ).rejects.toThrow('Já existe uma marca com esse nome');

      expect(mockBrandRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('updateBrand', () => {
    it('should update a brand when new name is unique', async () => {
      const updatedBrand = makeBrand({ name: 'Nome Atualizado' });
      mockBrandRepository.findAllByUser.mockResolvedValue([makeBrand()]);
      mockBrandRepository.existsByName.mockResolvedValue(false);
      mockBrandRepository.update.mockResolvedValue(updatedBrand);

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const dto: UpdateBrandDTO = { name: 'Nome Atualizado' };

      let updated: Brand | undefined;
      await act(async () => {
        updated = await result.current.updateBrand('brand-1', dto);
      });

      expect(updated).toEqual(updatedBrand);
      expect(mockBrandRepository.existsByName).toHaveBeenCalledWith('Nome Atualizado', 'brand-1');
      expect(mockBrandRepository.update).toHaveBeenCalledWith('brand-1', dto);
    });

    it('should skip name uniqueness check when name is not in update', async () => {
      const updatedBrand = makeBrand({ niche: 'Marketing Digital' });
      mockBrandRepository.findAllByUser.mockResolvedValue([makeBrand()]);
      mockBrandRepository.update.mockResolvedValue(updatedBrand);

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const dto: UpdateBrandDTO = { niche: 'Marketing Digital' };

      await act(async () => {
        await result.current.updateBrand('brand-1', dto);
      });

      expect(mockBrandRepository.existsByName).not.toHaveBeenCalled();
      expect(mockBrandRepository.update).toHaveBeenCalledWith('brand-1', dto);
    });

    it('should throw error when updated name already exists', async () => {
      mockBrandRepository.findAllByUser.mockResolvedValue([makeBrand()]);
      mockBrandRepository.existsByName.mockResolvedValue(true);

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const dto: UpdateBrandDTO = { name: 'Nome Duplicado' };

      await expect(
        act(async () => {
          await result.current.updateBrand('brand-1', dto);
        })
      ).rejects.toThrow('Já existe uma marca com esse nome');

      expect(mockBrandRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteBrand', () => {
    it('should delete a brand and invalidate cache', async () => {
      mockBrandRepository.findAllByUser.mockResolvedValue([makeBrand()]);
      mockBrandRepository.delete.mockResolvedValue(undefined);

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.deleteBrand('brand-1');
      });

      expect(mockBrandRepository.delete).toHaveBeenCalledWith('brand-1');
    });

    it('should throw error when delete fails', async () => {
      mockBrandRepository.findAllByUser.mockResolvedValue([makeBrand()]);
      mockBrandRepository.delete.mockRejectedValue(new Error('Erro ao excluir marca'));

      const { result } = renderHook(() => useBrands(), { wrapper: createWrapper() });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        act(async () => {
          await result.current.deleteBrand('brand-1');
        })
      ).rejects.toThrow('Erro ao excluir marca');
    });
  });
});
