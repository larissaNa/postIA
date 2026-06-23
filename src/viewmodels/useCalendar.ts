import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { calendarRepository } from '../repositories/calendar.repository';
import type { CalendarEvent } from '../models/types';

/**
 * Hook ViewModel para gerenciar o calendário editorial.
 *
 * Responsabilidades:
 * - Buscar eventos do mês corrente via TanStack Query
 * - Navegar entre meses (prev/next) com refetch automático
 * - Criar novos eventos de calendário (associar post a data)
 * - Mover eventos com optimistic update e rollback em caso de erro
 */
export function useCalendar() {
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth() + 1; // getMonth() é 0-indexed

  // Query para buscar eventos do mês atual
  const eventsQuery = useQuery({
    queryKey: ['calendar', 'events', year, month],
    queryFn: () => calendarRepository.findByMonth(year, month),
  });

  // Mutation para criar evento
  const createEventMutation = useMutation({
    mutationFn: ({ postId, date }: { postId: string; date: Date }) => {
      const scheduledDate = formatDate(date);
      return calendarRepository.createEvent({ postId, scheduledDate });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar', 'events', year, month] });
    },
  });

  // Mutation para mover evento com optimistic update
  const moveEventMutation = useMutation({
    mutationFn: ({ eventId, newDate }: { eventId: string; newDate: Date }) => {
      const scheduledDate = formatDate(newDate);
      return calendarRepository.updateEvent(eventId, { scheduledDate });
    },
    onMutate: async ({ eventId, newDate }) => {
      // Cancelar queries em andamento para evitar conflitos
      await queryClient.cancelQueries({ queryKey: ['calendar', 'events', year, month] });

      // Snapshot do estado anterior para rollback
      const previousEvents = queryClient.getQueryData<CalendarEvent[]>([
        'calendar',
        'events',
        year,
        month,
      ]);

      // Optimistic update: atualizar o cache local imediatamente
      queryClient.setQueryData<CalendarEvent[]>(
        ['calendar', 'events', year, month],
        (old) => {
          if (!old) return old;
          return old.map((event) =>
            event.id === eventId
              ? { ...event, scheduledDate: formatDate(newDate) }
              : event
          );
        }
      );

      return { previousEvents };
    },
    onError: (_error, _variables, context) => {
      // Rollback: restaurar estado anterior em caso de erro
      if (context?.previousEvents) {
        queryClient.setQueryData(
          ['calendar', 'events', year, month],
          context.previousEvents
        );
      }
    },
    onSettled: () => {
      // Invalidar para resync com o servidor
      queryClient.invalidateQueries({ queryKey: ['calendar', 'events', year, month] });
    },
  });

  /**
   * Navega para o mês anterior ou próximo.
   */
  function navigateMonth(direction: 'prev' | 'next'): void {
    setCurrentMonth((prev) => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  }

  /**
   * Cria um novo evento de calendário associando um post a uma data.
   */
  async function createEvent(postId: string, date: Date): Promise<CalendarEvent> {
    return createEventMutation.mutateAsync({ postId, date });
  }

  /**
   * Move um evento existente para uma nova data com optimistic update.
   * Em caso de erro, faz rollback para a data original.
   */
  async function moveEvent(eventId: string, newDate: Date): Promise<CalendarEvent> {
    return moveEventMutation.mutateAsync({ eventId, newDate });
  }

  // Combinar erros de query e mutations
  const error =
    eventsQuery.error ||
    createEventMutation.error ||
    moveEventMutation.error;

  return {
    events: eventsQuery.data ?? [],
    currentMonth,
    isLoading: eventsQuery.isLoading,
    navigateMonth,
    createEvent,
    moveEvent,
    error: error as Error | null,
  };
}

/**
 * Formata uma Date para string ISO (YYYY-MM-DD) compatível com o banco.
 */
function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
