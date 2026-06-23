import { supabase } from '../lib/supabase';
import type { IBrandKnowledgeRepository } from '../models/interfaces/brand-knowledge-repository.interface';
import type { BrandKnowledge, CreateBrandKnowledgeDTO, UpdateBrandKnowledgeDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo BrandKnowledge (camelCase).
 */
function mapRowToBrandKnowledge(row: Record<string, unknown>): BrandKnowledge {
  return {
    id: row.id as string,
    brandId: row.brand_id as string,
    description: row.description as string,
    differentials: row.differentials as string,
    products: row.products as string,
    services: row.services as string,
    faq: row.faq as string,
    competitors: row.competitors as string,
    brandPersonality: row.brand_personality as string,
    forbiddenTerms: row.forbidden_terms as string,
    preferredTerms: row.preferred_terms as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class BrandKnowledgeRepository implements IBrandKnowledgeRepository {
  async create(knowledge: CreateBrandKnowledgeDTO): Promise<BrandKnowledge> {
    const { data, error } = await supabase
      .from('brand_knowledge')
      .insert({
        brand_id: knowledge.brandId,
        description: knowledge.description,
        differentials: knowledge.differentials,
        products: knowledge.products,
        services: knowledge.services,
        faq: knowledge.faq,
        competitors: knowledge.competitors,
        brand_personality: knowledge.brandPersonality,
        forbidden_terms: knowledge.forbiddenTerms,
        preferred_terms: knowledge.preferredTerms,
      })
      .select()
      .single();

    if (error) {
      // Handle UNIQUE constraint violation on brand_id
      if (error.code === '23505') {
        throw new Error(
          'Esta marca já possui um registro de Brand Knowledge. Utilize a edição para atualizar as informações.'
        );
      }
      throw new Error(`Erro ao criar brand knowledge: ${error.message}`);
    }

    return mapRowToBrandKnowledge(data);
  }

  async update(id: string, knowledge: UpdateBrandKnowledgeDTO): Promise<BrandKnowledge> {
    const updateData: Record<string, unknown> = {};

    if (knowledge.description !== undefined) updateData.description = knowledge.description;
    if (knowledge.differentials !== undefined) updateData.differentials = knowledge.differentials;
    if (knowledge.products !== undefined) updateData.products = knowledge.products;
    if (knowledge.services !== undefined) updateData.services = knowledge.services;
    if (knowledge.faq !== undefined) updateData.faq = knowledge.faq;
    if (knowledge.competitors !== undefined) updateData.competitors = knowledge.competitors;
    if (knowledge.brandPersonality !== undefined) updateData.brand_personality = knowledge.brandPersonality;
    if (knowledge.forbiddenTerms !== undefined) updateData.forbidden_terms = knowledge.forbiddenTerms;
    if (knowledge.preferredTerms !== undefined) updateData.preferred_terms = knowledge.preferredTerms;

    const { data, error } = await supabase
      .from('brand_knowledge')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar brand knowledge: ${error.message}`);
    }

    return mapRowToBrandKnowledge(data);
  }

  async findByBrandId(brandId: string): Promise<BrandKnowledge | null> {
    const { data, error } = await supabase
      .from('brand_knowledge')
      .select()
      .eq('brand_id', brandId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // PGRST116 = "The result contains 0 rows" (no match found)
        return null;
      }
      throw new Error(`Erro ao buscar brand knowledge: ${error.message}`);
    }

    return mapRowToBrandKnowledge(data);
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('brand_knowledge')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao excluir brand knowledge: ${error.message}`);
    }
  }
}

// Instância singleton para uso na aplicação
export const brandKnowledgeRepository = new BrandKnowledgeRepository();
