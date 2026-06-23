import type {
  CalendarEvent,
  CreateCalendarEventDTO,
  UpdateCalendarEventDTO,
} from '../types';

export interface ICalendarRepository {
  createEvent(event: CreateCalendarEventDTO): Promise<CalendarEvent>;
  updateEvent(id: string, event: UpdateCalendarEventDTO): Promise<CalendarEvent>;
  deleteEvent(id: string): Promise<void>;
  findByMonth(year: number, month: number): Promise<CalendarEvent[]>;
  findByPostId(postId: string): Promise<CalendarEvent | null>;
}
