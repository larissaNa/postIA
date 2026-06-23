import type { GenerationJob, CreateGenerationJobDTO, UpdateGenerationJobDTO } from '../types';

export interface IGenerationJobRepository {
  create(job: CreateGenerationJobDTO): Promise<GenerationJob>;
  update(id: string, job: UpdateGenerationJobDTO): Promise<GenerationJob>;
  findById(id: string): Promise<GenerationJob | null>;
  findAllByUser(): Promise<GenerationJob[]>;
  findPendingByUser(): Promise<GenerationJob[]>;
  countProcessingByUser(): Promise<number>;
}
