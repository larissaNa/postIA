import type {
  Post,
  CreatePostDTO,
  UpdatePostDTO,
  PostFilters,
  Pagination,
  PaginatedResult,
  PostStatus,
  PostVersion,
  CreatePostVersionDTO,
} from '../types';

export interface IPostRepository {
  create(post: CreatePostDTO): Promise<Post>;
  update(id: string, post: UpdatePostDTO): Promise<Post>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<Post | null>;
  findAll(filters: PostFilters, pagination: Pagination): Promise<PaginatedResult<Post>>;
  updateStatus(id: string, status: PostStatus): Promise<Post>;
  search(query: string, filters: PostFilters): Promise<PaginatedResult<Post>>;
  getVersionHistory(postId: string): Promise<PostVersion[]>;
  createVersion(postId: string, version: CreatePostVersionDTO): Promise<PostVersion>;
}
