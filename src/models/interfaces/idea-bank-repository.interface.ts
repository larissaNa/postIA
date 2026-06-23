import type { IdeaBank, CreateIdeaBankDTO } from '../types';

export interface IIdeaBankRepository {
  create(ideaBank: CreateIdeaBankDTO): Promise<IdeaBank>;
  findById(id: string): Promise<IdeaBank | null>;
  findAllByBrand(brandId: string): Promise<IdeaBank[]>;
  findAllByUser(): Promise<IdeaBank[]>;
  delete(id: string): Promise<void>;
}
