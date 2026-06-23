import type { StorySequence, CreateStorySequenceDTO, UpdateStorySequenceDTO } from '../types';

export interface IStoryRepository {
  create(storySequence: CreateStorySequenceDTO): Promise<StorySequence>;
  findById(id: string): Promise<StorySequence | null>;
  findAllByBrand(brandId: string): Promise<StorySequence[]>;
  findAllByUser(): Promise<StorySequence[]>;
  update(id: string, storySequence: UpdateStorySequenceDTO): Promise<StorySequence>;
  delete(id: string): Promise<void>;
}
