import type { AdminUserListItem, Pagination, PaginatedResult } from '../types';

export interface IAdminRepository {
  findAllUsers(pagination: Pagination): Promise<PaginatedResult<AdminUserListItem>>;
}
