import { supabase } from '../lib/supabase';
import type { ICalendarRepository } from '../models/interfaces/calendar-repository.interface';
import type { CalendarEvent, CreateCalendarEventDTO, UpdateCalendarEventDTO } from '../models/types';

/**
 * Mapeia uma row do banco (snake_case) para o tipo CalendarEvent (camelCase).
 */
function mapRowToCalendarEvent(row: Record<string, unknown>): CalendarEvent {
  return {
    id: row.id as string,
    postId: row.post_id as string,
    userId: row.user_id as string,
    scheduledDate: row.scheduled_date as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export class CalendarRepository implements ICalendarRepository {
  async createEvent(event: CreateCalendarEventDTO): Promise<CalendarEvent> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Usuário não autenticado');
    }

    const { data, error } = await supabase
      .from('calendar_events')
      .insert({
        post_id: event.postId,
        user_id: user.id,
        scheduled_date: event.scheduledDate,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao criar evento de calendário: ${error.message}`);
    }

    return mapRowToCalendarEvent(data);
  }

  async updateEvent(id: string, event: UpdateCalendarEventDTO): Promise<CalendarEvent> {
    const { data, error } = await supabase
      .from('calendar_events')
      .update({
        scheduled_date: event.scheduledDate,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`Erro ao atualizar evento de calendário: ${error.message}`);
    }

    return mapRowToCalendarEvent(data);
  }

  async deleteEvent(id: string): Promise<void> {
    const { error } = await supabase
      .from('calendar_events')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Erro ao excluir evento de calendário: ${error.message}`);
    }
  }

  async findByMonth(year: number, month: number): Promise<CalendarEvent[]> {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endMonth = month === 12 ? 1 : month + 1;
    const endYear = month === 12 ? year + 1 : year;
    const endDate = `${endYear}-${String(endMonth).padStart(2, '0')}-01`;

    const { data, error } = await supabase
      .from('calendar_events')
      .select('*, post:posts(*)')
      .gte('scheduled_date', startDate)
      .lt('scheduled_date', endDate)
      .order('scheduled_date', { ascending: true });

    if (error) {
      throw new Error(`Erro ao buscar eventos do mês: ${error.message}`);
    }

    return (data || []).map(mapRowToCalendarEvent);
  }

  async findByPostId(postId: string): Promise<CalendarEvent | null> {
    const { data, error } = await supabase
      .from('calendar_events')
      .select()
      .eq('post_id', postId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Erro ao buscar evento por post: ${error.message}`);
    }

    return mapRowToCalendarEvent(data);
  }
}

// Instância singleton para uso na aplicação
export const calendarRepository = new CalendarRepository();
