import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import type { UserRole } from '../models/types';

async function fetchUserRole(): Promise<UserRole> {
  const { data: sessionData } = await supabase.auth.getUser();

  if (!sessionData.user) {
    return 'user';
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', sessionData.user.id)
    .single();

  if (error || !data) {
    return 'user';
  }

  return (data.role as UserRole) ?? 'user';
}

export function useUserRole() {
  const { data: role, isLoading } = useQuery({
    queryKey: ['user', 'role'],
    queryFn: fetchUserRole,
    staleTime: 5 * 60 * 1000, // Cache por 5 minutos
  });

  const currentRole: UserRole = role ?? 'user';

  return {
    role: currentRole,
    isAdmin: currentRole === 'admin',
    isLoading,
  };
}
