import type { ContentPlan, CreateContentPlanDTO } from '../types';

export interface IPlanningRepository {
  create(plan: CreateContentPlanDTO): Promise<ContentPlan>;
  findById(id: string): Promise<ContentPlan | null>;
  findAllByBrand(brandId: string): Promise<ContentPlan[]>;
  findAllByUser(): Promise<ContentPlan[]>;
  delete(id: string): Promise<void>;
}
