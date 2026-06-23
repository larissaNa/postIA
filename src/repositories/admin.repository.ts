import { supabase } from '../lib/supabase';
import type { IAdminRepository } from '../models/interfaces/admin-repository.interface';
import type { AdminUserListItem, Pagination, PaginatedResult } from '../models/types';

interface ProfileRow {
  id: string;
  user_id: string;
  full_name: string;
  created_at: string;
}

function mapRowToAdminUserListItem(row: ProfileRow, email: string): AdminUserListItem {
  return {
    id: row.user_id,
    fullName: row.full_name,
    email,
    createdAt: row.created_at,
  };
}

export class AdminRepository implements IAdminRepository {
  async findAllUsers(pagination: Pagination): Promise<PaginatedResult<AdminUserListItem>> {
    const { page, pageSize } = pagination;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    // Busca profiles com contagem total, ordenado por created_at DESC
    const { data, error, count } = await supabase
      .from('profiles')
      .select('id, user_id, full_name, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(`Erro ao listar usuários: ${error.message}`);
    }

    const profiles = (data || []) as ProfileRow[];
    const total = count ?? 0;
    const totalPages = Math.ceil(total / pageSize);

    // Busca emails dos usuários via auth (usando supabase admin ou rpc)
    // Como estamos no frontend, buscamos o email via uma view ou coluna exposta.
    // Alternativa: usar uma RPC ou view que expõe emails para admins.
    // Para o MVP, assumimos que existe uma coluna email na tabela profiles ou uma view.
    // Busca emails via tabela auth.users acessível por RPC admin_get_user_emails
    const userIds = profiles.map((p) => p.user_id);

    let emailMap: Record<string, string> = {};

    if (userIds.length > 0) {
      const { data: emailData, error: emailError } = await supabase
        .rpc('get_user_emails', { user_ids: userIds });

      if (!emailError && emailData) {
        for (const item of emailData as Array<{ user_id: string; email: string }>) {
          emailMap[item.user_id] = item.email;
        }
      }
    }

    const users = profiles.map((row) =>
      mapRowToAdminUserListItem(row, emailMap[row.user_id] || '')
    );

    return {
      data: users,
      total,
      page,
      pageSize,
      totalPages,
    };
  }
}

// Instância singleton para uso na aplicação
export const adminRepository = new AdminRepository();
