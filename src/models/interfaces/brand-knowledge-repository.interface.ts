import type { BrandKnowledge, CreateBrandKnowledgeDTO, UpdateBrandKnowledgeDTO } from '../types';

export interface IBrandKnowledgeRepository {
  create(knowledge: CreateBrandKnowledgeDTO): Promise<BrandKnowledge>;
  update(id: string, knowledge: UpdateBrandKnowledgeDTO): Promise<BrandKnowledge>;
  findByBrandId(brandId: string): Promise<BrandKnowledge | null>;
  delete(id: string): Promise<void>;
}
