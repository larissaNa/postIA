import { supabase } from '../lib/supabase';
import type { IContentVersionRepository } from '../models/interfaces/content-version-repository.interface';
import type { ContentVersion, ContentEntityType, CreateContentVersionDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo ContentVersion (camelCase).
 */
function mapRowToContentVersion(row: Record<string, unknown>): ContentVersion {
  return {
    id: row.id as string,
    contentType: row.content_type as ContentVersion['contentType'],
    contentId: row.content_id as string,
    versionNumber: row.version_number as number,
    data: row.data as Record<string, unknown>,
    action: row.action as ContentVersion['action'],
    userId: row.user_id as string,
    createdAt: row.created_at as string,
  };
}

export class ContentVersionRepository implements IContentVersionRepository {
  async create(version: CreateContentVersionDTO): Promise<ContentVersion> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('content_versions')
      .insert({
        content_type: version.contentType,
        content_id: version.contentId,
        version_number: version.versionNumber,
        data: version.data,
        action: version.action,
        user_id: user.id,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar versão de conteúdo: ${error.message}`);
    }

    return mapRowToContentVersion(data);
  }

  async findByContent(contentType: ContentEntityType, contentId: string): Promise<ContentVersion[]> {
    const { data, error } = await supabase
      .from('content_versions')
      .select()
      .eq('content_type', contentType)
      .eq('content_id', contentId)
      .order('version_number', { ascending: false });

    if (error) {
      throw new Error(`Erro ao buscar versões de conteúdo: ${error.message}`);
    }

    return (data || []).map(mapRowToContentVersion);
  }

  async findById(id: string): Promise<ContentVersion | null> {
    const { data, error } = await supabase
      .from('content_versions')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Erro ao buscar versão de conteúdo: ${error.message}`);
    }

    return mapRowToContentVersion(data);
  }

  async getLatestVersion(contentType: ContentEntityType, contentId: string): Promise<number> {
    const { data, error } = await supabase
      .from('content_versions')
      .select('version_number')
      .eq('content_type', contentType)
      .eq('content_id', contentId)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Erro ao buscar última versão: ${error.message}`);
    }

    if (!data) {
      return 0;
    }

    return data.version_number as number;
  }
}

// Instância singleton para uso na aplicação
export const contentVersionRepository = new ContentVersionRepository();
