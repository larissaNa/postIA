import { useState } from 'react';
import { useCalendar } from '@/viewmodels/useCalendar';
import { Button } from '@/shared/components/ui/button';
import { Skeleton } from '@/shared/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/shared/components/ui/dialog';
import type { CalendarEvent, Platform } from '@/models/types';

// ============================================================
// Constants
// ============================================================

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const MONTH_LABELS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const platformColors: Record<Platform, string> = {
  instagram: 'bg-pink-100 text-pink-800',
  tiktok: 'bg-gray-100 text-gray-800',
  linkedin: 'bg-blue-100 text-blue-800',
  facebook: 'bg-indigo-100 text-indigo-800',
  twitter: 'bg-sky-100 text-sky-800',
};

const platformLabels: Record<Platform, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  twitter: 'Twitter/X',
};

// ============================================================
// Helpers
// ============================================================

/**
 * Returns an array of day cells for the calendar grid.
 * Includes leading nulls for days before the 1st of the month.
 */
function getCalendarDays(year: number, month: number): (Date | null)[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDayOfWeek = firstDay.getDay();

  const days: (Date | null)[] = [];

  // Leading empty cells
  for (let i = 0; i < startDayOfWeek; i++) {
    days.push(null);
  }

  // Actual days of the month
  for (let d = 1; d <= lastDay.getDate(); d++) {
    days.push(new Date(year, month, d));
  }

  return days;
}

/**
 * Checks if two dates represent the same calendar day.
 */
function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

/**
 * Checks if a date is today.
 */
function isToday(date: Date): boolean {
  return isSameDay(date, new Date());
}

/**
 * Parses a scheduled date string (YYYY-MM-DD) to a Date.
 */
function parseScheduledDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// ============================================================
// Loading Skeleton
// ============================================================

function CalendarSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-9" />
          <Skeleton className="h-9 w-9" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
        {Array.from({ length: 35 }).map((_, i) => (
          <Skeleton key={i + 7} className="h-24 w-full" />
        ))}
      </div>
    </div>
  );
}

// ============================================================
// Error Toast (inline banner)
// ============================================================

function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      className="flex items-center justify-between rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      role="alert"
    >
      <span>{message}</span>
      <button
        onClick={onDismiss}
        className="ml-4 text-destructive hover:opacity-70"
        aria-label="Fechar erro"
      >
        ✕
      </button>
    </div>
  );
}

// ============================================================
// Platform Badge
// ============================================================

function PlatformBadge({ platform }: { platform: Platform }) {
  return (
    <span
      className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight ${platformColors[platform]}`}
    >
      {platformLabels[platform]}
    </span>
  );
}

// ============================================================
// Calendar Event Item (draggable)
// ============================================================

interface CalendarEventItemProps {
  event: CalendarEvent;
  onClick: (event: CalendarEvent) => void;
}

function CalendarEventItem({ event, onClick }: CalendarEventItemProps) {
  function handleDragStart(e: React.DragEvent<HTMLDivElement>) {
    e.dataTransfer.setData('text/plain', event.id);
    e.dataTransfer.effectAllowed = 'move';
  }

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={(e) => {
        e.stopPropagation();
        onClick(event);
      }}
      className="cursor-grab rounded border border-border bg-card px-1.5 py-1 text-xs shadow-sm transition-colors hover:bg-accent active:cursor-grabbing"
      title={event.post?.title || 'Post agendado'}
    >
      <p className="truncate font-medium leading-tight">
        {event.post?.title || `Post ${event.postId.slice(0, 8)}`}
      </p>
      {event.post?.platform && (
        <PlatformBadge platform={event.post.platform} />
      )}
    </div>
  );
}

// ============================================================
// Day Cell (droppable)
// ============================================================

interface DayCellProps {
  date: Date;
  events: CalendarEvent[];
  onDropEvent: (eventId: string, newDate: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
}

function DayCell({ date, events, onDropEvent, onEventClick }: DayCellProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(false);
    const eventId = e.dataTransfer.getData('text/plain');
    if (eventId) {
      onDropEvent(eventId, date);
    }
  }

  const today = isToday(date);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`min-h-[80px] rounded-md border p-1 transition-colors md:min-h-[100px] ${
        isDragOver
          ? 'border-primary bg-primary/5'
          : 'border-border bg-background'
      } ${today ? 'ring-2 ring-primary/30' : ''}`}
    >
      <div className="mb-1 flex items-center justify-between">
        <span
          className={`text-xs font-medium ${
            today
              ? 'rounded-full bg-primary px-1.5 py-0.5 text-primary-foreground'
              : 'text-muted-foreground'
          }`}
        >
          {date.getDate()}
        </span>
      </div>
      <div className="space-y-1">
        {events.map((event) => (
          <CalendarEventItem
            key={event.id}
            event={event}
            onClick={onEventClick}
          />
        ))}
      </div>
    </div>
  );
}

// ============================================================
// Event Detail Dialog
// ============================================================

interface EventDetailDialogProps {
  event: CalendarEvent | null;
  open: boolean;
  onClose: () => void;
}

function EventDetailDialog({ event, open, onClose }: EventDetailDialogProps) {
  if (!event) return null;

  const post = event.post;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{post?.title || 'Detalhes do Evento'}</DialogTitle>
          <DialogDescription>
            Agendado para{' '}
            {parseScheduledDate(event.scheduledDate).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}
          </DialogDescription>
        </DialogHeader>

        {post ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <PlatformBadge platform={post.platform} />
              <span className="text-xs text-muted-foreground capitalize">
                {post.contentType}
              </span>
            </div>

            <div>
              <h4 className="text-sm font-medium text-muted-foreground">Legenda</h4>
              <p className="mt-1 whitespace-pre-wrap text-sm">{post.caption}</p>
            </div>

            {post.cta && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground">CTA</h4>
                <p className="mt-1 text-sm">{post.cta}</p>
              </div>
            )}

            {post.hashtags && post.hashtags.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground">Hashtags</h4>
                <p className="mt-1 text-sm text-muted-foreground">
                  {post.hashtags.map((h) => `#${h}`).join(' ')}
                </p>
              </div>
            )}

            {post.visualSuggestion && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground">Sugestão Visual</h4>
                <p className="mt-1 text-sm">{post.visualSuggestion}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Detalhes do post não disponíveis.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// Empty Month State
// ============================================================

function EmptyMonthState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-muted-foreground/50"
      >
        <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
        <line x1="16" x2="16" y1="2" y2="6" />
        <line x1="8" x2="8" y1="2" y2="6" />
        <line x1="3" x2="21" y1="10" y2="10" />
      </svg>
      <p className="mt-4 text-sm font-medium text-muted-foreground">
        Nenhum conteúdo agendado para este mês
      </p>
      <p className="mt-1 text-xs text-muted-foreground/70">
        Arraste posts para datas no calendário para agendar conteúdos.
      </p>
    </div>
  );
}

// ============================================================
// CalendarPage
// ============================================================

export function CalendarPage() {
  const {
    events,
    currentMonth,
    isLoading,
    navigateMonth,
    moveEvent,
    error,
  } = useCalendar();

  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth(); // 0-indexed for getCalendarDays
  const days = getCalendarDays(year, month);

  /**
   * Handle drop: moves an event to a new date.
   * The useCalendar hook already handles optimistic update + rollback.
   */
  async function handleDropEvent(eventId: string, newDate: Date) {
    try {
      setErrorMessage(null);
      await moveEvent(eventId, newDate);
    } catch {
      setErrorMessage('Não foi possível mover o evento. Tente novamente.');
    }
  }

  function handleEventClick(event: CalendarEvent) {
    setSelectedEvent(event);
    setDialogOpen(true);
  }

  function handleCloseDialog() {
    setDialogOpen(false);
    setSelectedEvent(null);
  }

  /**
   * Get events for a specific day.
   */
  function getEventsForDay(date: Date): CalendarEvent[] {
    return events.filter((event) => {
      const eventDate = parseScheduledDate(event.scheduledDate);
      return isSameDay(eventDate, date);
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Calendário Editorial</h1>
        <CalendarSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Calendário Editorial</h1>

      {/* Error Banner */}
      {(errorMessage || error) && (
        <ErrorBanner
          message={errorMessage || error?.message || 'Ocorreu um erro.'}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {MONTH_LABELS[month]} {year}
        </h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigateMonth('prev')}
            aria-label="Mês anterior"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigateMonth('next')}
            aria-label="Próximo mês"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="py-2 text-center text-xs font-medium text-muted-foreground"
            >
              {label}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, index) => {
            if (!day) {
              return (
                <div
                  key={`empty-${index}`}
                  className="min-h-[80px] rounded-md border border-transparent md:min-h-[100px]"
                />
              );
            }

            const dayEvents = getEventsForDay(day);

            return (
              <DayCell
                key={day.toISOString()}
                date={day}
                events={dayEvents}
                onDropEvent={handleDropEvent}
                onEventClick={handleEventClick}
              />
            );
          })}
        </div>
      </div>

      {/* Empty Month State */}
      {events.length === 0 && <EmptyMonthState />}

      {/* Event Detail Dialog */}
      <EventDetailDialog
        event={selectedEvent}
        open={dialogOpen}
        onClose={handleCloseDialog}
      />
    </div>
  );
}
