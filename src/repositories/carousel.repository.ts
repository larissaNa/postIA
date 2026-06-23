import { supabase } from '../lib/supabase';
import type { ICarouselRepository } from '../models/interfaces/carousel-repository.interface';
import type { Carousel, CreateCarouselDTO, UpdateCarouselDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo Carousel (camelCase).
 */
function mapRowToCarousel(row: Record<string, unknown>): Carousel {
  return {
    id: row.id as string,
    brandId: row.brand_id as string,
    userId: row.user_id as string,
    theme: row.theme as string,
    slides: row.slides as Carousel['slides'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class CarouselRepository implements ICarouselRepository {
  async create(carousel: CreateCarouselDTO): Promise<Carousel> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('carousels')
      .insert({
        brand_id: carousel.brandId,
        user_id: user.id,
        theme: carousel.theme,
        slides: carousel.slides,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar carrossel: ${error.message}`);
    }

    return mapRowToCarousel(data);
  }

  async findById(id: string): Promise<Carousel | null> {
    const { data, error } = await supabase
      .from('carousels')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Erro ao buscar carrossel: ${error.message}`);
    }

    return mapRowToCarousel(data);
  }

  async findAllByBrand(brandId: string): Promise<Carousel[]> {
    const { data, error } = await supabase
      .from('carousels')
      .select()
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar carrosséis por marca: ${error.message}`);
    }

    return (data || []).map(mapRowToCarousel);
  }

  async findAllByUser(): Promise<Carousel[]> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    const { data, error } = await supabase
      .from('carousels')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar carrosséis: ${error.message}`);
    }

    return (data || []).map(mapRowToCarousel);
  }

  async update(id: string, carousel: UpdateCarouselDTO): Promise<Carousel> {
    const updateData: Record<string, unknown> = {};

    if (carousel.theme !== undefined) updateData.theme = carousel.theme;
    if (carousel.slides !== undefined) updateData.slides = carousel.slides;

    const { data, error } = await supabase
      .from('carousels')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar carrossel: ${error.message}`);
    }

    return mapRowToCarousel(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('carousels')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao excluir carrossel: ${error.message}`);
    }
  }
}

// Instância singleton para uso na aplicação
export const carouselRepository = new CarouselRepository();
