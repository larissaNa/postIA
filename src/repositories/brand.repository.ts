import { supabase } from '../lib/supabase';
import type { IBrandRepository } from '../models/interfaces/brand-repository.interface';
import type { Brand, CreateBrandDTO, UpdateBrandDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo Brand (camelCase).
 */
function mapRowToBrand(row: Record<string, unknown>): Brand {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    name: row.name as string,
    niche: row.niche as string,
    targetAudience: row.target_audience as string,
    toneOfVoice: row.tone_of_voice as string,
    marketingGoals: row.marketing_goals as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class BrandRepository implements IBrandRepository {
  async create(brand: CreateBrandDTO): Promise<Brand> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('brands')
      .insert({
        user_id: user.id,
        name: brand.name,
        niche: brand.niche,
        target_audience: brand.targetAudience,
        tone_of_voice: brand.toneOfVoice,
        marketing_goals: brand.marketingGoals,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar marca: ${error.message}`);
    }

    return mapRowToBrand(data);
  }

  async update(id: string, brand: UpdateBrandDTO): Promise<Brand> {
    const updateData: Record<string, unknown> = {};

    if (brand.name !== undefined) updateData.name = brand.name;
    if (brand.niche !== undefined) updateData.niche = brand.niche;
    if (brand.targetAudience !== undefined) updateData.target_audience = brand.targetAudience;
    if (brand.toneOfVoice !== undefined) updateData.tone_of_voice = brand.toneOfVoice;
    if (brand.marketingGoals !== undefined) updateData.marketing_goals = brand.marketingGoals;

    const { data, error } = await supabase
      .from('brands')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar marca: ${error.message}`);
    }

    return mapRowToBrand(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('brands')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao excluir marca: ${error.message}`);
    }
  }

  async findById(id: string): Promise<Brand | null> {
    const { data, error } = await supabase
      .from('brands')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // PGRST116 = "The result contains 0 rows" (no match found)
        return null;
      }
      throw new Error(`Erro ao buscar marca: ${error.message}`);
    }

    return mapRowToBrand(data);
  }

  async findAllByUser(): Promise<Brand[]> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    const { data, error } = await supabase
      .from('brands')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar marcas: ${error.message}`);
    }

    return (data || []).map(mapRowToBrand);
  }

  async existsByName(name: string, excludeId?: string): Promise<boolean> {
    // Comparação case-insensitive usando ilike com valor exato
    let query = supabase
      .from('brands')
      .select('id')
      .ilike('name', name);

    if (excludeId) {
      query = query.neq('id', excludeId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Erro ao verificar nome de marca: ${error.message}`);
    }

    return (data?.length ?? 0) > 0;
  }
}

// Instância singleton para uso na aplicação
export const brandRepository = new BrandRepository();
