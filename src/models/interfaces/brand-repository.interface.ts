import type { Brand, CreateBrandDTO, UpdateBrandDTO } from '../types';

export interface IBrandRepository {
  create(brand: CreateBrandDTO): Promise<Brand>;
  update(id: string, brand: UpdateBrandDTO): Promise<Brand>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Brand | null>;
  findAllByUser(): Promise<Brand[]>;
  existsByName(name: string, excludeId?: string): Promise<boolean>;
}
