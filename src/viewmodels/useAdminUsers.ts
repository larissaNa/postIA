import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminRepository } from '../repositories/admin.repository';
import type { AdminUserListItem } from '../models/types';

const PAGE_SIZE = 10;

export function useAdminUsers() {
  const [currentPage, setCurrentPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'users', currentPage],
    queryFn: () =>
      adminRepository.findAllUsers({ page: currentPage, pageSize: PAGE_SIZE }),
  });

  const setPage = (page: number) => {
    if (page >= 1 && (!data || page <= data.totalPages)) {
      setCurrentPage(page);
    }
  };

  return {
    users: (data?.data ?? []) as AdminUserListItem[],
    totalPages: data?.totalPages ?? 0,
    currentPage,
    isLoading,
    setPage,
    error: error as Error | null,
  };
}
