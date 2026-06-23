import { supabase } from '../lib/supabase';
import { captureError } from '../lib/sentry';
import type { IPostRepository } from '../models/interfaces/post-repository.interface';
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
} from '../models/types';

const DEFAULT_PAGE_SIZE = 12;

interface PostRow {
  id: string;
  brand_id: string;
  user_id: string;
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visual_suggestion: string;
  platform: string;
  content_type: string;
  topic: string;
  status: string;
  current_version: number;
  created_at: string;
  updated_at: string;
}

interface PostVersionRow {
  id: string;
  post_id: string;
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  visual_suggestion: string;
  version_number: number;
  created_at: string;
}

/**
 * Mapeia uma row do banco (snake_case) para o tipo Post (camelCase).
 */
function mapRowToPost(row: PostRow): Post {
  return {
    id: row.id,
    brandId: row.brand_id,
    userId: row.user_id,
    title: row.title,
    caption: row.caption,
    cta: row.cta,
    hashtags: row.hashtags,
    visualSuggestion: row.visual_suggestion,
    platform: row.platform as Post['platform'],
    contentType: row.content_type as Post['contentType'],
    topic: row.topic,
    status: row.status as Post['status'],
    currentVersion: row.current_version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Mapeia uma row de versão do banco (snake_case) para PostVersion (camelCase).
 */
function mapRowToPostVersion(row: PostVersionRow): PostVersion {
  return {
    id: row.id,
    postId: row.post_id,
    title: row.title,
    caption: row.caption,
    cta: row.cta,
    hashtags: row.hashtags,
    visualSuggestion: row.visual_suggestion,
    versionNumber: row.version_number,
    createdAt: row.created_at,
  };
}

export class PostRepository implements IPostRepository {
  async create(post: CreatePostDTO): Promise<Post> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const insertData: Record<string, unknown> = {
      brand_id: post.brandId,
      user_id: user.id,
      title: post.title,
      caption: post.caption,
      cta: post.cta,
      hashtags: post.hashtags,
      visual_suggestion: post.visualSuggestion,
      platform: post.platform,
      content_type: post.contentType,
      topic: post.topic,
      status: post.status,
    };

    if (post.rewrittenFromId) {
      insertData.rewritten_from_id = post.rewrittenFromId;
    }

    const { data, error } = await supabase
      .from('posts')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.create',
      });
      throw new Error(`Erro ao criar post: ${error.message}`);
    }

    return mapRowToPost(data as PostRow);
  }

  async update(id: string, post: UpdatePostDTO): Promise<Post> {
    const updateData: Record<string, unknown> = {};

    if (post.title !== undefined) updateData.title = post.title;
    if (post.caption !== undefined) updateData.caption = post.caption;
    if (post.cta !== undefined) updateData.cta = post.cta;
    if (post.hashtags !== undefined) updateData.hashtags = post.hashtags;
    if (post.visualSuggestion !== undefined) updateData.visual_suggestion = post.visualSuggestion;
    if (post.status !== undefined) updateData.status = post.status;

    const { data, error } = await supabase
      .from('posts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.update',
      });
      throw new Error(`Erro ao atualizar post: ${error.message}`);
    }

    return mapRowToPost(data as PostRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id);

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.delete',
      });
      throw new Error(`Erro ao excluir post: ${error.message}`);
    }
  }

  async findById(id: string): Promise<Post | null> {
    const { data, error } = await supabase
      .from('posts')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      captureError(new Error(error.message), {
        operationType: 'post.findById',
      });
      throw new Error(`Erro ao buscar post: ${error.message}`);
    }

    return mapRowToPost(data as PostRow);
  }

  async findAll(filters: PostFilters, pagination: Pagination): Promise<PaginatedResult<Post>> {
    const pageSize = pagination.pageSize || DEFAULT_PAGE_SIZE;
    const page = pagination.page || 1;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('posts')
      .select('*', { count: 'exact' });

    query = this.applyFilters(query, filters);

    query = query
      .order('created_at', { ascending: false })
      .range(from, to);

    const { data, error, count } = await query;

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.findAll',
      });
      throw new Error(`Erro ao listar posts: ${error.message}`);
    }

    const total = count ?? 0;

    return {
      data: (data as PostRow[]).map(mapRowToPost),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async updateStatus(id: string, status: PostStatus): Promise<Post> {
    const { data, error } = await supabase
      .from('posts')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.updateStatus',
      });
      throw new Error(`Erro ao atualizar status do post: ${error.message}`);
    }

    return mapRowToPost(data as PostRow);
  }

  async search(query: string, filters: PostFilters): Promise<PaginatedResult<Post>> {
    const pageSize = DEFAULT_PAGE_SIZE;
    const page = 1;
    const from = 0;
    const to = pageSize - 1;

    // Busca por título, legenda ou hashtags usando textSearch/ilike
    const searchTerm = `%${query}%`;

    let dbQuery = supabase
      .from('posts')
      .select('*', { count: 'exact' });

    // Aplica filtros de contexto
    dbQuery = this.applyFilters(dbQuery, filters);

    // Aplica busca por texto em título, legenda ou hashtags
    dbQuery = dbQuery.or(
      `title.ilike.${searchTerm},caption.ilike.${searchTerm},hashtags.cs.{"${query}"}`
    );

    dbQuery = dbQuery
      .order('created_at', { ascending: false })
      .range(from, to);

    const { data, error, count } = await dbQuery;

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.search',
      });
      throw new Error(`Erro ao buscar posts: ${error.message}`);
    }

    const total = count ?? 0;

    return {
      data: (data as PostRow[]).map(mapRowToPost),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getVersionHistory(postId: string): Promise<PostVersion[]> {
    const { data, error } = await supabase
      .from('post_versions')
      .select()
      .eq('post_id', postId)
      .order('version_number', { ascending: false });

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.getVersionHistory',
      });
      throw new Error(`Erro ao buscar histórico de versões: ${error.message}`);
    }

    return (data as PostVersionRow[]).map(mapRowToPostVersion);
  }

  async createVersion(postId: string, version: CreatePostVersionDTO): Promise<PostVersion> {
    const { data, error } = await supabase
      .from('post_versions')
      .insert({
        post_id: postId,
        title: version.title,
        caption: version.caption,
        cta: version.cta,
        hashtags: version.hashtags,
        visual_suggestion: version.visualSuggestion,
        version_number: version.versionNumber,
      })
      .select()
      .single();

    if (error) {
      captureError(new Error(error.message), {
        operationType: 'post.createVersion',
      });
      throw new Error(`Erro ao criar versão do post: ${error.message}`);
    }

    // Atualiza o current_version no post principal
    await supabase
      .from('posts')
      .update({ current_version: version.versionNumber })
      .eq('id', postId);

    return mapRowToPostVersion(data as PostVersionRow);
  }

  /**
   * Aplica filtros à query do Supabase.
   * Filtros são combinados com lógica AND.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: PostFilters): any {
    if (filters.brandId) {
      query = query.eq('brand_id', filters.brandId);
    }

    if (filters.platform) {
      query = query.eq('platform', filters.platform);
    }

    if (filters.contentType) {
      query = query.eq('content_type', filters.contentType);
    }

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.dateFrom) {
      query = query.gte('created_at', filters.dateFrom);
    }

    if (filters.dateTo) {
      query = query.lte('created_at', filters.dateTo);
    }

    return query;
  }
}

// Instância singleton para uso na aplicação
export const postRepository = new PostRepository();
