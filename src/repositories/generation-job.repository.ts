import { supabase } from '../lib/supabase';
import type { IGenerationJobRepository } from '../models/interfaces/generation-job-repository.interface';
import type { GenerationJob, CreateGenerationJobDTO, UpdateGenerationJobDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo GenerationJob (camelCase).
 */
function mapRowToGenerationJob(row: Record<string, unknown>): GenerationJob {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    jobType: row.job_type as GenerationJob['jobType'],
    status: row.status as GenerationJob['status'],
    payload: row.payload as Record<string, unknown>,
    resultId: (row.result_id as string) || null,
    startedAt: (row.started_at as string) || null,
    completedAt: (row.completed_at as string) || null,
    error: (row.error as string) || null,
  };
}

export class GenerationJobRepository implements IGenerationJobRepository {
  async create(job: CreateGenerationJobDTO): Promise<GenerationJob> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('generation_jobs')
      .insert({
        user_id: user.id,
        job_type: job.jobType,
        payload: job.payload,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar job de geração: ${error.message}`);
    }

    return mapRowToGenerationJob(data);
  }

  async update(id: string, job: UpdateGenerationJobDTO): Promise<GenerationJob> {
    const updateData: Record<string, unknown> = {};

    if (job.status !== undefined) updateData.status = job.status;
    if (job.resultId !== undefined) updateData.result_id = job.resultId;
    if (job.startedAt !== undefined) updateData.started_at = job.startedAt;
    if (job.completedAt !== undefined) updateData.completed_at = job.completedAt;
    if (job.error !== undefined) updateData.error = job.error;

    const { data, error } = await supabase
      .from('generation_jobs')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar job de geração: ${error.message}`);
    }

    return mapRowToGenerationJob(data);
  }

  async findById(id: string): Promise<GenerationJob | null> {
    const { data, error } = await supabase
      .from('generation_jobs')
      .select()
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Erro ao buscar job de geração: ${error.message}`);
    }

    return mapRowToGenerationJob(data);
  }

  async findAllByUser(): Promise<GenerationJob[]> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    const { data, error } = await supabase
      .from('generation_jobs')
      .select()
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Erro ao listar jobs de geração: ${error.message}`);
    }

    return (data || []).map(mapRowToGenerationJob);
  }

  async findPendingByUser(): Promise<GenerationJob[]> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    // Ordem FIFO: jobs mais antigos primeiro
    const { data, error } = await supabase
      .from('generation_jobs')
      .select()
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Erro ao listar jobs pendentes: ${error.message}`);
    }

    return (data || []).map(mapRowToGenerationJob);
  }

  async countProcessingByUser(): Promise<number> {
    // RLS filtra automaticamente pelo user_id do usuário autenticado
    const { count, error } = await supabase
      .from('generation_jobs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'processing');

    if (error) {
      throw new Error(`Erro ao contar jobs em processamento: ${error.message}`);
    }

    return count ?? 0;
  }
}

// Instância singleton para uso na aplicação
export const generationJobRepository = new GenerationJobRepository();
