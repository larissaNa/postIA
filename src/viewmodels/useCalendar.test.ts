import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement } from 'react';
import type { CalendarEvent } from '../models/types';

// Mock do calendarRepository
vi.mock('../repositories/calendar.repository', () => ({
  calendarRepository: {
    findByMonth: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
  },
}));

import { calendarRepository } from '../repositories/calendar.repository';
import { useCalendar } from './useCalendar';

const mockedRepo = vi.mocked(calendarRepository);

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

const mockEvent: CalendarEvent = {
  id: 'event-1',
  postId: 'post-1',
  userId: 'user-1',
  scheduledDate: '2024-06-15',
  createdAt: '2024-06-01T00:00:00Z',
  updatedAt: '2024-06-01T00:00:00Z',
};

describe('useCalendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve buscar eventos do mês atual ao montar', async () => {
    mockedRepo.findByMonth.mockResolvedValue([mockEvent]);

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.events).toEqual([mockEvent]);
    expect(result.current.error).toBeNull();
  });

  it('deve navegar para o mês anterior', async () => {
    mockedRepo.findByMonth.mockResolvedValue([]);

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const initialMonth = result.current.currentMonth.getMonth();

    act(() => {
      result.current.navigateMonth('prev');
    });

    const expectedMonth = initialMonth === 0 ? 11 : initialMonth - 1;
    expect(result.current.currentMonth.getMonth()).toBe(expectedMonth);
  });

  it('deve navegar para o próximo mês', async () => {
    mockedRepo.findByMonth.mockResolvedValue([]);

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    const initialMonth = result.current.currentMonth.getMonth();

    act(() => {
      result.current.navigateMonth('next');
    });

    const expectedMonth = initialMonth === 11 ? 0 : initialMonth + 1;
    expect(result.current.currentMonth.getMonth()).toBe(expectedMonth);
  });

  it('deve criar um novo evento de calendário', async () => {
    const newEvent: CalendarEvent = {
      id: 'event-2',
      postId: 'post-2',
      userId: 'user-1',
      scheduledDate: '2024-06-20',
      createdAt: '2024-06-10T00:00:00Z',
      updatedAt: '2024-06-10T00:00:00Z',
    };

    mockedRepo.findByMonth.mockResolvedValue([]);
    mockedRepo.createEvent.mockResolvedValue(newEvent);

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    let createdEvent: CalendarEvent | undefined;
    await act(async () => {
      createdEvent = await result.current.createEvent('post-2', new Date(2024, 5, 20));
    });

    expect(createdEvent).toEqual(newEvent);
    expect(mockedRepo.createEvent).toHaveBeenCalledWith({
      postId: 'post-2',
      scheduledDate: '2024-06-20',
    });
  });

  it('deve mover um evento existente para nova data', async () => {
    const movedEvent: CalendarEvent = {
      ...mockEvent,
      scheduledDate: '2024-06-25',
    };

    mockedRepo.findByMonth.mockResolvedValue([mockEvent]);
    mockedRepo.updateEvent.mockResolvedValue(movedEvent);

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    let updatedEvent: CalendarEvent | undefined;
    await act(async () => {
      updatedEvent = await result.current.moveEvent('event-1', new Date(2024, 5, 25));
    });

    expect(updatedEvent).toEqual(movedEvent);
    expect(mockedRepo.updateEvent).toHaveBeenCalledWith('event-1', {
      scheduledDate: '2024-06-25',
    });
  });

  it('deve fazer rollback do optimistic update em caso de erro no moveEvent', async () => {
    mockedRepo.findByMonth.mockResolvedValue([mockEvent]);
    mockedRepo.updateEvent.mockRejectedValue(new Error('Erro de rede'));

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // Evento original deve estar presente
    expect(result.current.events[0].scheduledDate).toBe('2024-06-15');

    // Tentar mover (deve falhar)
    await act(async () => {
      try {
        await result.current.moveEvent('event-1', new Date(2024, 5, 25));
      } catch {
        // Erro esperado
      }
    });

    // Após o rollback, refetch será chamado - mockar com dados originais
    mockedRepo.findByMonth.mockResolvedValue([mockEvent]);

    await waitFor(() => {
      expect(result.current.events[0].scheduledDate).toBe('2024-06-15');
    });
  });

  it('deve expor erro quando a query falha', async () => {
    mockedRepo.findByMonth.mockRejectedValue(new Error('Falha na conexão'));

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe('Falha na conexão');
    expect(result.current.events).toEqual([]);
  });

  it('deve retornar o currentMonth como instância de Date', async () => {
    mockedRepo.findByMonth.mockResolvedValue([]);

    const { result } = renderHook(() => useCalendar(), {
      wrapper: createWrapper(),
    });

    expect(result.current.currentMonth).toBeInstanceOf(Date);
  });
});
