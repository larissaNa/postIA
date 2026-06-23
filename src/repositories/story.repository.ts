import { supabase } from '../lib/supabase';
import type { IStoryRepository } from '../models/interfaces/story-repository.interface';
import type { StorySequence, CreateStorySequenceDTO, UpdateStorySequenceDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo StorySequence (camelCase).
 */
function mapRowToStorySequence(row: Record<string, unknown>): StorySequence {
  return {
    id: row.id as string,
    brandId: row.brand_id as string,
    userId: row.user_id as string,
    theme: row.theme as string,
    storyCount: row.story_count as number,
    stories: row.stories as StorySequence['stories'],
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class StoryRepository implements IStoryRepository {
  async create(storySequence: CreateStorySequenceDTO): Promise<StorySequence> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('story_sequences')
      .insert({
        brand_id: storySequence.brandId,
        user_id: user.id,
        theme: storySequence.theme,
        story_count: storySequence.storyCount,
        stories: storySequence.stories,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar sequência de stories: ${error.message}`);
    }

    return mapRowToStorySequence(data);
  }

  async findById(id: string): Promise<StorySequence | null> {
    const { data, error } = await supabase
      .from('story_sequences')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Erro ao buscar sequência de stories: ${error.message}`);
    }

    return mapRowToStorySequence(data);
  }

  async findAllByBrand(brandId: string): Promise<StorySequence[]> {
    const { data, error } = await supabase
      .from('story_sequences')
      .select()
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar sequências de stories por marca: ${error.message}`);
    }

    return (data || []).map(mapRowToStorySequence);
  }

  async findAllByUser(): Promise<StorySequence[]> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    const { data, error } = await supabase
      .from('story_sequences')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar sequências de stories: ${error.message}`);
    }

    return (data || []).map(mapRowToStorySequence);
  }

  async update(id: string, storySequence: UpdateStorySequenceDTO): Promise<StorySequence> {
    const updateData: Record<string, unknown> = {};

    if (storySequence.theme !== undefined) updateData.theme = storySequence.theme;
    if (storySequence.stories !== undefined) updateData.stories = storySequence.stories;

    const { data, error } = await supabase
      .from('story_sequences')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar sequência de stories: ${error.message}`);
    }

    return mapRowToStorySequence(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('story_sequences')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao excluir sequência de stories: ${error.message}`);
    }
  }
}

// Instância singleton para uso na aplicação
export const storyRepository = new StoryRepository();
