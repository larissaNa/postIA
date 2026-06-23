import { supabase } from '../lib/supabase';
import type { IPlanningRepository } from '../models/interfaces/planning-repository.interface';
import type { ContentPlan, CreateContentPlanDTO } from '../models/types';

interface ContentPlanRow {
  id: string;
  brand_id: string;
  user_id: string;
  objective: string;
  period_days: number;
  plan_data: ContentPlan['planData'];
  suggested_frequency: number;
  created_at: string;
}

function mapRowToPlan(row: ContentPlanRow): ContentPlan {
  return {
    id: row.id,
    brandId: row.brand_id,
    userId: row.user_id,
    objective: row.objective,
    periodDays: row.period_days as ContentPlan['periodDays'],
    planData: row.plan_data,
    suggestedFrequency: row.suggested_frequency,
    createdAt: row.created_at,
  };
}

export const planningRepository: IPlanningRepository = {
  async create(plan: CreateContentPlanDTO): Promise<ContentPlan> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('content_plans')
      .insert({
        brand_id: plan.brandId,
        user_id: user.id,
        objective: plan.objective,
        period_days: plan.periodDays,
        plan_data: plan.planData,
        suggested_frequency: plan.suggestedFrequency,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create content plan: ${error.message}`);
    }

    return mapRowToPlan(data as ContentPlanRow);
  },

  async findById(id: string): Promise<ContentPlan | null> {
    const { data, error } = await supabase
      .from('content_plans')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to find content plan: ${error.message}`);
    }

    return mapRowToPlan(data as ContentPlanRow);
  },

  async findAllByBrand(brandId: string): Promise<ContentPlan[]> {
    const { data, error } = await supabase
      .from('content_plans')
      .select()
      .eq('brand_id', brandId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to find content plans by brand: ${error.message}`);
    }

    return (data as ContentPlanRow[]).map(mapRowToPlan);
  },

  async findAllByUser(): Promise<ContentPlan[]> {
    const { data, error } = await supabase
      .from('content_plans')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to find content plans: ${error.message}`);
    }

    return (data as ContentPlanRow[]).map(mapRowToPlan);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('content_plans')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete content plan: ${error.message}`);
    }
  },
};
