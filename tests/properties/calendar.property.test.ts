import { describe, expect, vi, beforeEach } from 'vitest';
import { test } from '@fast-check/vitest';
import fc from 'fast-check';
import type { CalendarEvent } from '../../src/models/types';

// Mock the supabase module
const mockSingle = vi.fn();
const mockEq = vi.fn();
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockFrom = vi.fn();

vi.mock('../../src/lib/supabase', () => {
  return {
    supabase: {
      from: (...args: unknown[]) => mockFrom(...args),
    },
  };
});

/**
 * Property 14: Eventos de calendário associam posts a datas corretamente
 *
 * Para qualquer post e data válida, criar ou mover um CalendarEvent SHALL resultar
 * em um evento cuja data scheduled_date é igual à data especificada e cuja associação
 * com o post permanece intacta.
 *
 * **Validates: Requirements 7.2, 7.3**
 */
describe('Property 14: Eventos de calendário associam posts a datas corretamente', () => {
  let CalendarRepository: typeof import('../../src/repositories/calendar.repository').CalendarRepository;

  beforeEach(async () => {
    vi.clearAllMocks();
    const mod = await import('../../src/repositories/calendar.repository');
    CalendarRepository = mod.CalendarRepository;
  });

  // Generators
  const validUuid = fc.uuid({ version: 4 });

  // Generate valid YYYY-MM-DD date strings
  const validDate = fc
    .record({
      year: fc.integer({ min: 2020, max: 2030 }),
      month: fc.integer({ min: 1, max: 12 }),
      day: fc.integer({ min: 1, max: 28 }), // Use 28 to avoid invalid day/month combos
    })
    .map(({ year, month, day }) => `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);

  // Generate valid ISO timestamp strings
  const validTimestamp = validDate.map((d) => `${d}T12:00:00.000Z`);

  /**
   * Helper to set up mock for createEvent.
   * Simulates Supabase insert behavior returning the created row (snake_case).
   */
  function setupCreateMock(postId: string, scheduledDate: string, eventId: string, userId: string, createdAt: string): CalendarEvent {
    const dbRow = {
      id: eventId,
      post_id: postId,
      user_id: userId,
      scheduled_date: scheduledDate,
      created_at: createdAt,
      updated_at: createdAt,
    };

    mockSingle.mockResolvedValue({ data: dbRow, error: null });
    mockSelect.mockReturnValue({ single: mockSingle });
    mockInsert.mockReturnValue({ select: mockSelect });
    mockFrom.mockReturnValue({ insert: mockInsert });

    return {
      id: eventId,
      postId,
      userId,
      scheduledDate,
      createdAt,
      updatedAt: createdAt,
    };
  }

  /**
   * Helper to set up mock for updateEvent.
   * Simulates Supabase update behavior returning the updated row (snake_case).
   */
  function setupUpdateMock(eventId: string, postId: string, userId: string, newDate: string, createdAt: string): CalendarEvent {
    const updatedAt = new Date().toISOString();
    const dbRow = {
      id: eventId,
      post_id: postId,
      user_id: userId,
      scheduled_date: newDate,
      created_at: createdAt,
      updated_at: updatedAt,
    };

    mockSingle.mockResolvedValue({ data: dbRow, error: null });
    mockSelect.mockReturnValue({ single: mockSingle });
    mockEq.mockReturnValue({ select: mockSelect });
    mockUpdate.mockReturnValue({ eq: mockEq });
    mockFrom.mockReturnValue({ update: mockUpdate });

    return {
      id: eventId,
      postId,
      userId,
      scheduledDate: newDate,
      createdAt,
      updatedAt,
    };
  }

  test.prop([validUuid, validDate, validUuid, validUuid, validTimestamp])(
    'SHALL create a CalendarEvent with the correct post_id and scheduled_date',
    async (postId, scheduledDate, eventId, userId, createdAt) => {
      const repository = new CalendarRepository();

      const expectedEvent = setupCreateMock(postId, scheduledDate, eventId, userId, createdAt);

      const result = await repository.createEvent({ postId, scheduledDate });

      expect(result.postId).toBe(postId);
      expect(result.scheduledDate).toBe(scheduledDate);
      expect(result).toEqual(expectedEvent);
      expect(mockFrom).toHaveBeenCalledWith('calendar_events');
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          post_id: postId,
          scheduled_date: scheduledDate,
        })
      );
    }
  );

  test.prop([validUuid, validDate, validDate, validUuid, validUuid, validTimestamp])(
    'SHALL update only the scheduled_date when moving an event, keeping post association intact',
    async (eventId, originalDate, newDate, postId, userId, createdAt) => {
      // Ensure the dates are different
      fc.pre(originalDate !== newDate);

      const repository = new CalendarRepository();

      const expectedEvent = setupUpdateMock(eventId, postId, userId, newDate, createdAt);

      const result = await repository.updateEvent(eventId, { scheduledDate: newDate });

      // The post association remains intact
      expect(result.postId).toBe(postId);
      // The scheduled_date is updated to the new date
      expect(result.scheduledDate).toBe(newDate);
      expect(result).toEqual(expectedEvent);
      expect(mockFrom).toHaveBeenCalledWith('calendar_events');
      expect(mockUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          scheduled_date: newDate,
        })
      );
      expect(mockEq).toHaveBeenCalledWith('id', eventId);
    }
  );

  test.prop([validUuid, validDate, validUuid, validUuid, validTimestamp])(
    'SHALL have scheduled_date in the result matching exactly the specified date',
    async (postId, scheduledDate, eventId, userId, createdAt) => {
      const repository = new CalendarRepository();

      setupCreateMock(postId, scheduledDate, eventId, userId, createdAt);

      const result = await repository.createEvent({ postId, scheduledDate });

      // The scheduled_date in the result must be exactly the one specified
      expect(result.scheduledDate).toStrictEqual(scheduledDate);
      // The postId in the result must be exactly the one specified
      expect(result.postId).toStrictEqual(postId);
    }
  );
});
