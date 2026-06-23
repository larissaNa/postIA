import type { Carousel, CreateCarouselDTO, UpdateCarouselDTO } from '../types';

export interface ICarouselRepository {
  create(carousel: CreateCarouselDTO): Promise<Carousel>;
  findById(id: string): Promise<Carousel | null>;
  findAllByBrand(brandId: string): Promise<Carousel[]>;
  findAllByUser(): Promise<Carousel[]>;
  update(id: string, carousel: UpdateCarouselDTO): Promise<Carousel>;
  delete(id: string): Promise<void>;
}
