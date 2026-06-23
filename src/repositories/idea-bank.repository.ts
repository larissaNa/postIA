import { supabase } from '../lib/supabase';
import type { IIdeaBankRepository } from '../models/interfaces/idea-bank-repository.interface';
import type { IdeaBank, CreateIdeaBankDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo IdeaBank (camelCase).
 */
function mapRowToIdeaBank(row: Record<string, unknown>): IdeaBank {
  return {
    id: row.id as string,
    brandId: row.brand_id as string,
    userId: row.user_id as string,
    periodDays: row.period_days as IdeaBank['periodDays'],
    quantity: row.quantity as number,
    ideas: row.ideas as IdeaBank['ideas'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class IdeaBankRepository implements IIdeaBankRepository {
  async create(ideaBank: CreateIdeaBankDTO): Promise<IdeaBank> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('idea_banks')
      .insert({
        user_id: user.id,
        brand_id: ideaBank.brandId,
        period_days: ideaBank.periodDays,
        quantity: ideaBank.quantity,
        ideas: ideaBank.ideas,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar banco de ideias: ${error.message}`);
    }

    return mapRowToIdeaBank(data);
  }

  async findById(id: string): Promise<IdeaBank | null> {
    const { data, error } = await supabase
      .from('idea_banks')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Erro ao buscar banco de ideias: ${error.message}`);
    }

    return mapRowToIdeaBank(data);
  }

  async findAllByBrand(brandId: string): Promise<IdeaBank[]> {
    const { data, error } = await supabase
      .from('idea_banks')
      .select()
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar bancos de ideias por marca: ${error.message}`);
    }

    return (data || []).map(mapRowToIdeaBank);
  }

  async findAllByUser(): Promise<IdeaBank[]> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    const { data, error } = await supabase
      .from('idea_banks')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar bancos de ideias: ${error.message}`);
    }

    return (data || []).map(mapRowToIdeaBank);
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('idea_banks')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao excluir banco de ideias: ${error.message}`);
    }
  }
}

// Instância singleton para uso na aplicação
export const ideaBankRepository = new IdeaBankRepository();
